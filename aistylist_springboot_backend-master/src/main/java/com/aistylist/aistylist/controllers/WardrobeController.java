package com.aistylist.aistylist.controllers;

import com.aistylist.aistylist.dto.AiStylistRequest;
import com.aistylist.aistylist.dto.AiStylistResponse;
import com.aistylist.aistylist.dto.OutfitSelectionResponse;
import com.aistylist.aistylist.dto.ReferenceItem;
import com.aistylist.aistylist.jpa.models.UserJpa;
import com.aistylist.aistylist.jpa.models.WardrobeItemJpa;
import com.aistylist.aistylist.jpa.repoes.WardrobeItemJpaRepo;
import com.aistylist.aistylist.services.DailyRateLimitService;
import com.aistylist.aistylist.services.GeminiService;
import com.aistylist.aistylist.services.special.CustomHttpServletRequestService;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.HttpServletRequest;
import lombok.AllArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * "Closet Remix" — build outfits from the clothes a user actually owns.
 *
 * Flow:
 *  1) POST /extract  — user uploads a photo of themselves wearing clothes; we crop out each
 *     real garment and save it to their personal wardrobe (wardrobe_items table).
 *  2) GET  /items     — list the user's saved wardrobe.
 *  3) DELETE /items/{id} — remove one.
 *  4) POST /compose   — Gemini picks the best outfit using ONLY items from steps 1-2 (never a
 *     brand catalog, never an invented item), Spring resolves the real DB records, and — if
 *     requested — renders the person wearing exactly those real wardrobe items.
 *
 * Every Gemini call goes through Spring Boot -> Python, same as the rest of the app. The API key
 * never touches the browser.
 */
@RestController
@RequestMapping("/api/wardrobe")
@AllArgsConstructor
@CrossOrigin(origins = "*", allowedHeaders = "*")
@Slf4j
public class WardrobeController {

    private final GeminiService geminiService;
    private final WardrobeItemJpaRepo wardrobeRepo;
    private final CustomHttpServletRequestService requestService;
    private final DailyRateLimitService rateLimitService;
    private final ObjectMapper objectMapper = new ObjectMapper();

    // Hard ceiling on total wardrobe size per user, independent of the daily extraction cap —
    // keeps the table from growing unbounded since images are stored as base64 TEXT (same
    // storage-size reasoning as the Saved Looks cap elsewhere in the app).
    private static final long MAX_WARDROBE_ITEMS = 60;

    public static class ExtractRequest {
        private String image_b64;
        private String language;
        public String getImage_b64() { return image_b64; }
        public void setImage_b64(String v) { this.image_b64 = v; }
        public String getLanguage() { return language; }
        public void setLanguage(String v) { this.language = v; }
    }

    public static class ComposeRequest {
        private String image_b64; // a current full-body photo of the person, for styling context / render target
        private String occasion;
        private String language;
        private boolean imageGen;
        public String getImage_b64() { return image_b64; }
        public void setImage_b64(String v) { this.image_b64 = v; }
        public String getOccasion() { return occasion; }
        public void setOccasion(String v) { this.occasion = v; }
        public String getLanguage() { return language; }
        public void setLanguage(String v) { this.language = v; }
        public boolean isImageGen() { return imageGen; }
        public void setImageGen(boolean v) { this.imageGen = v; }
    }

    @PostMapping("/extract")
    public ResponseEntity<?> extract(@RequestBody ExtractRequest body, HttpServletRequest httpRequest) {
        UserJpa user = requestService.getCurrentlyLoggedInUser(httpRequest);
        if (user == null) return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));

        long currentCount = wardrobeRepo.countByUserId(user.getId());
        if (currentCount >= MAX_WARDROBE_ITEMS) {
            return ResponseEntity.status(409).body(Map.of(
                "error", "Your wardrobe is full (" + MAX_WARDROBE_ITEMS + " items max). Delete some items first.",
                "limit", MAX_WARDROBE_ITEMS
            ));
        }

        DailyRateLimitService.LimitResult limit = rateLimitService.tryConsume(user.getId(), "wardrobe-extract");
        if (!limit.allowed) {
            return ResponseEntity.status(429).body(Map.of(
                "error", "Daily limit reached for this tool. Come back tomorrow.",
                "tool", "wardrobe-extract", "limitPerDay", limit.limit, "usedToday", limit.usedToday));
        }

        try {
            List<Map<String, Object>> garments = geminiService.extractWardrobeByGemini(body.getImage_b64(), body.getLanguage());

            long now = System.currentTimeMillis();
            long remainingSlots = MAX_WARDROBE_ITEMS - currentCount;
            List<WardrobeItemJpa> toSave = garments.stream()
                .limit(Math.max(0, remainingSlots))
                .map(g -> WardrobeItemJpa.builder()
                    .user(user)
                    .category(String.valueOf(g.getOrDefault("category", "ACCESSORY")))
                    .name(String.valueOf(g.getOrDefault("name", "Unnamed item")))
                    .description(String.valueOf(g.getOrDefault("description", "")))
                    .colorHex(g.get("colorHex") != null ? String.valueOf(g.get("colorHex")) : null)
                    .imageB64(String.valueOf(g.get("imageBase64")))
                    .createdAt(now)
                    .build())
                .toList();

            List<WardrobeItemJpa> saved = wardrobeRepo.saveAll(toSave);
            boolean truncated = garments.size() > saved.size();

            return ResponseEntity.ok(Map.of(
                "items", saved.stream().map(this::toMap).toList(),
                "truncated", truncated
            ));
        } catch (Exception e) {
            log.error("wardrobe-extract failed for user {}: {}", user.getId(), e.getMessage(), e);
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @GetMapping("/items")
    public ResponseEntity<?> listItems(HttpServletRequest httpRequest) {
        UserJpa user = requestService.getCurrentlyLoggedInUser(httpRequest);
        if (user == null) return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));
        List<Map<String, Object>> items = wardrobeRepo.findByUserIdOrderByCreatedAtDesc(user.getId())
            .stream().map(this::toMap).toList();
        return ResponseEntity.ok(items);
    }

    @DeleteMapping("/items/{id}")
    public ResponseEntity<?> deleteItem(@PathVariable Long id, HttpServletRequest httpRequest) {
        UserJpa user = requestService.getCurrentlyLoggedInUser(httpRequest);
        if (user == null) return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));
        List<WardrobeItemJpa> owned = wardrobeRepo.findByIdInAndUserId(List.of(id), user.getId());
        if (owned.isEmpty()) return ResponseEntity.status(404).body(Map.of("error", "Item not found"));
        wardrobeRepo.delete(owned.get(0));
        return ResponseEntity.ok(Map.of("message", "Item deleted"));
    }

    @PostMapping("/compose")
    public ResponseEntity<?> compose(@RequestBody ComposeRequest body, HttpServletRequest httpRequest) {
        UserJpa user = requestService.getCurrentlyLoggedInUser(httpRequest);
        if (user == null) return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));

        DailyRateLimitService.LimitResult limit = rateLimitService.tryConsume(user.getId(), "wardrobe-compose");
        if (!limit.allowed) {
            return ResponseEntity.status(429).body(Map.of(
                "error", "Daily limit reached for this tool. Come back tomorrow.",
                "tool", "wardrobe-compose", "limitPerDay", limit.limit, "usedToday", limit.usedToday));
        }

        try {
            List<WardrobeItemJpa> wardrobe = wardrobeRepo.findByUserIdOrderByCreatedAtDesc(user.getId());
            if (wardrobe.isEmpty()) {
                return ResponseEntity.badRequest().body(Map.of("error",
                    "Your wardrobe is empty. Extract some items from a photo first."));
            }

            if (body.getImage_b64() == null || body.getImage_b64().isBlank()) {
                return ResponseEntity.badRequest().body(Map.of("error", "Please upload a current photo of yourself."));
            }

            List<Map<String, Object>> wardrobeForPrompt = new java.util.ArrayList<>();
            for (WardrobeItemJpa w : wardrobe) {
                Map<String, Object> m = new java.util.LinkedHashMap<>();
                m.put("id", w.getId());
                m.put("name", w.getName());
                m.put("category", w.getCategory());
                m.put("color", w.getColorHex() != null ? w.getColorHex() : "");
                wardrobeForPrompt.add(m);
            }
            String wardrobeJson = objectMapper.writeValueAsString(wardrobeForPrompt);

            OutfitSelectionResponse selection = geminiService.selectWardrobeOutfitByGemini(
                body.getImage_b64(), body.getOccasion(), wardrobeJson, body.getLanguage());

            List<Long> ids = selection.getSelectedItemIds() != null ? selection.getSelectedItemIds() : List.of();
            List<WardrobeItemJpa> chosen = wardrobeRepo.findByIdInAndUserId(ids, user.getId());

            String imageB64 = null;
            if (body.isImageGen() && !chosen.isEmpty()) {
                List<ReferenceItem> referenceItems = chosen.stream()
                    .map(w -> new ReferenceItem(w.getImageB64(), w.getName(), w.getCategory(), w.getColorHex()))
                    .toList();
                AiStylistRequest aiRequest = new AiStylistRequest();
                aiRequest.setImage_b64(body.getImage_b64());
                aiRequest.setOccasion(body.getOccasion());
                aiRequest.setLanguage(body.getLanguage());
                aiRequest.setReferenceItems(referenceItems);
                AiStylistResponse imgResponse = geminiService.aiStylistByGemini(aiRequest, null);
                imageB64 = imgResponse != null ? imgResponse.getImage_b64() : null;
            }

            return ResponseEntity.ok(Map.of(
                "image_b64", imageB64 != null ? imageB64 : "",
                "report", selection.getStylingNotes() != null ? selection.getStylingNotes() : "",
                "selectedItems", chosen.stream().map(this::toMap).toList()
            ));
        } catch (Exception e) {
            log.error("wardrobe-compose failed for user {}: {}", user.getId(), e.getMessage(), e);
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    private Map<String, Object> toMap(WardrobeItemJpa w) {
        Map<String, Object> m = new java.util.HashMap<>();
        m.put("id", w.getId());
        m.put("category", w.getCategory());
        m.put("name", w.getName());
        m.put("description", w.getDescription());
        m.put("colorHex", w.getColorHex());
        m.put("imageB64", w.getImageB64());
        m.put("createdAt", w.getCreatedAt());
        return m;
    }
}
