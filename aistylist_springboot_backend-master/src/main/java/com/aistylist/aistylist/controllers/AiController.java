package com.aistylist.aistylist.controllers;

import java.util.Map;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import com.aistylist.aistylist.services.GeminiService;
import com.aistylist.aistylist.services.CatalogService;
import com.aistylist.aistylist.services.DailyRateLimitService;
import com.aistylist.aistylist.services.special.CustomHttpServletRequestService;
import com.aistylist.aistylist.jpa.models.UserJpa;
import com.aistylist.aistylist.dto.AiStylistRequest;
import com.aistylist.aistylist.dto.AiStylistResponse;
import com.aistylist.aistylist.dto.ColorsCoherenceRequest;
import com.aistylist.aistylist.dto.GenerateModelRequest;
import com.aistylist.aistylist.dto.MimickPoseRequest;
import com.aistylist.aistylist.dto.VirtualTryOnRequest;
import jakarta.servlet.http.HttpServletRequest;
import lombok.AllArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@RestController
@RequestMapping("/api/ai")
@AllArgsConstructor
@CrossOrigin(origins = "*", allowedHeaders = "*")
@Slf4j
public class AiController {

    private final GeminiService geminiService;
    private final CatalogService catalogService;
    private final CustomHttpServletRequestService requestService;
    private final DailyRateLimitService rateLimitService;

    // ── Rate outfit ──────────────────────────────────────────────────────────
    @PostMapping("/rate-outfit")
    public ResponseEntity<?> rateOutfit(@RequestParam("image") MultipartFile image, HttpServletRequest httpRequest) {
        UserJpa user = requestService.getCurrentlyLoggedInUser(httpRequest);
        if (user == null) return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));
        DailyRateLimitService.LimitResult limit = rateLimitService.tryConsume(user.getId(), "rate-outfit");
        if (!limit.allowed) return rateLimited("rate-outfit", limit);
        try {
            String result = geminiService.rateOutfitByGemini(image);
            return ResponseEntity.ok(result);
        } catch (Exception e) {
            log.error("rate-outfit failed for user {}: {}", user.getId(), e.getMessage(), e);
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    // ── Color coherence ──────────────────────────────────────────────────────
    @PostMapping("/rate-color-coherence")
    public ResponseEntity<?> rateColorCoherence(@RequestBody ColorsCoherenceRequest request, HttpServletRequest httpRequest) {
        UserJpa user = requestService.getCurrentlyLoggedInUser(httpRequest);
        if (user == null) return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));
        DailyRateLimitService.LimitResult limit = rateLimitService.tryConsume(user.getId(), "color-coherence");
        if (!limit.allowed) return rateLimited("color-coherence", limit);
        try {
            String result = geminiService.rateColorCoherenceByGemini(request);
            return ResponseEntity.ok(result);
        } catch (Exception e) {
            log.error("rate-color-coherence failed for user {}: {}", user.getId(), e.getMessage(), e);
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    // ── AI Stylist (Free Style) ─────────────────────────────────────────────
    @PostMapping("/ai-stylist")
    public ResponseEntity<?> aiStylist(@RequestBody AiStylistRequest request, HttpServletRequest httpRequest) {
        UserJpa user = requestService.getCurrentlyLoggedInUser(httpRequest);
        if (user == null) return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));
        DailyRateLimitService.LimitResult limit = rateLimitService.tryConsume(user.getId(), "ai-stylist");
        if (!limit.allowed) return rateLimited("ai-stylist", limit);
        try {
            AiStylistResponse response = geminiService.aiStylistByGemini(request, null);
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            log.error("ai-stylist failed for user {}: {}", user.getId(), e.getMessage(), e);
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    // ── Shop the Look (Shop Brands + Complete My Look) ─────────────────────────
    // Real item data always comes from OUR database, never from Gemini's guesses.
    // Gemini's only job is to pick ONE outfit's worth of item IDs (structured JSON),
    // and optionally render an image wearing exactly those items.
    @PostMapping("/ai-stylist/shop")
    public ResponseEntity<?> shopTheLook(
            @RequestBody ShopRequest body,
            HttpServletRequest request) {
        UserJpa user = requestService.getCurrentlyLoggedInUser(request);
        if (user == null) return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));
        DailyRateLimitService.LimitResult limit = rateLimitService.tryConsume(user.getId(), "shop-the-look");
        if (!limit.allowed) return rateLimited("shop-the-look", limit);
        try {
            String mode = (body.getMode() != null && !body.getMode().isBlank()) ? body.getMode() : "shop";
            String catalogJson = catalogService.buildCatalogItemsJson(body.getBrandId());

            if (catalogJson.equals("[]")) {
                return ResponseEntity.badRequest().body(Map.of("error",
                    "No catalog items available for the selected brand yet."));
            }

            // 1) Ask Gemini to pick ONE outfit's item IDs from the real catalog (structured output)
            com.aistylist.aistylist.dto.OutfitSelectionRequest selectionRequest =
                new com.aistylist.aistylist.dto.OutfitSelectionRequest(
                    body.getImage_b64(), body.getOccasion(), mode, catalogJson, body.getLanguage());
            com.aistylist.aistylist.dto.OutfitSelectionResponse selection =
                geminiService.selectOutfitByGemini(selectionRequest);

            java.util.List<Long> ids = selection.getSelectedItemIds() != null
                ? selection.getSelectedItemIds() : java.util.List.of();

            // 2) Resolve the REAL items from our DB — never trust AI-authored item fields
            java.util.List<Map<String, Object>> items = catalogService.getItemsByIds(ids).stream()
                .map(catalogService::itemToMapPublic)
                .toList();

            String imageB64 = null;
            // 3) Only "shop" mode supports image generation, and only if the toggle is on
            if ("shop".equals(mode) && body.isImageGen() && !items.isEmpty()) {
                // Ground the render in the REAL product photos, not just a text description,
                // so the generated look actually matches the catalog items. Each photo is labeled
                // with its category/name/color so Gemini can't confuse which item goes where
                // (unlabeled images were causing it to correctly match some items but reinterpret others).
                java.util.List<com.aistylist.aistylist.dto.ReferenceItem> referenceItems = new java.util.ArrayList<>();
                for (Map<String, Object> item : items) {
                    String url = (String) item.get("imageUrl");
                    String b64 = geminiService.downloadImageAsBase64(url);
                    String name = String.valueOf(item.get("name"));
                    String category = String.valueOf(item.get("category"));
                    if (b64 != null) {
                        referenceItems.add(new com.aistylist.aistylist.dto.ReferenceItem(
                            b64, name, category, (String) item.get("color")));
                        log.debug("[SHOP IMG GEN] {} '{}' — photo attached", category, name);
                    } else {
                        log.debug("[SHOP IMG GEN] {} '{}' — NO PHOTO (imageUrl missing or fetch failed), will fall back to text description for this item", category, name);
                    }
                }

                AiStylistRequest aiRequest = new AiStylistRequest();
                aiRequest.setImage_b64(body.getImage_b64());
                aiRequest.setOccasion(body.getOccasion());
                aiRequest.setLanguage(body.getLanguage());
                if (!referenceItems.isEmpty()) {
                    aiRequest.setReferenceItems(referenceItems);
                }
                // Items without a fetchable photo still get described in text so nothing is silently dropped
                java.util.List<Map<String, Object>> itemsWithoutPhoto = items.stream()
                    .filter(i -> referenceItems.stream().noneMatch(r -> r.getName().equals(i.get("name"))))
                    .toList();
                if (!itemsWithoutPhoto.isEmpty()) {
                    StringBuilder itemsDesc = new StringBuilder();
                    itemsWithoutPhoto.forEach(i -> itemsDesc.append("- ").append(i.get("name"))
                        .append(" (").append(i.get("category")).append(i.get("color") != null ? ", " + i.get("color") : "")
                        .append(") by ").append(i.get("brandName")).append("\n"));
                    aiRequest.setShopContext("Also dress them in these items (no photo available, use this description):\n" + itemsDesc);
                }
                AiStylistResponse imgResponse = geminiService.aiStylistByGemini(aiRequest, null);
                imageB64 = imgResponse != null ? imgResponse.getImage_b64() : null;
            }

            Map<String, Object> result = new java.util.HashMap<>();
            result.put("image_b64", imageB64 != null ? imageB64 : "");
            result.put("report", selection.getStylingNotes());
            result.put("taggedItems", items);
            return ResponseEntity.ok(result);
        } catch (Exception e) {
            log.error("shop-the-look failed for user {}: {}", user.getId(), e.getMessage(), e);
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    // ── Virtual Try-On ───────────────────────────────────────────────────────
    @PostMapping("/virtual-try-on")
    public ResponseEntity<?> virtualTryOn(
            @RequestBody VirtualTryOnRequest request,
            @RequestParam(value = "model", required = false, defaultValue = "default") String model,
            HttpServletRequest httpRequest) {
        UserJpa user = requestService.getCurrentlyLoggedInUser(httpRequest);
        if (user == null) return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));
        DailyRateLimitService.LimitResult limit = rateLimitService.tryConsume(user.getId(), "virtual-try-on");
        if (!limit.allowed) return rateLimited("virtual-try-on", limit);
        try {
            String result = geminiService.virtualTryOnByGemini(request, model);
            return ResponseEntity.ok(result);
        } catch (Exception e) {
            log.error("virtual-try-on (model={}) failed for user {}: {}", model, user.getId(), e.getMessage(), e);
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    // ── Generate Model ───────────────────────────────────────────────────────
    @PostMapping("/generate-model")
    public ResponseEntity<?> generateModel(@RequestBody GenerateModelRequest request, HttpServletRequest httpRequest) {
        UserJpa user = requestService.getCurrentlyLoggedInUser(httpRequest);
        if (user == null) return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));
        DailyRateLimitService.LimitResult limit = rateLimitService.tryConsume(user.getId(), "generate-model");
        if (!limit.allowed) return rateLimited("generate-model", limit);
        try {
            String result = geminiService.generateOutfitByImagen(java.util.Optional.of(request));
            return ResponseEntity.ok(result);
        } catch (Exception e) {
            log.error("generate-model failed for user {}: {}", user.getId(), e.getMessage(), e);
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    // ── Mimick Pose ──────────────────────────────────────────────────────────
    @PostMapping("/mimick-pose")
    public ResponseEntity<?> mimickPose(@RequestBody MimickPoseRequest request, HttpServletRequest httpRequest) {
        UserJpa user = requestService.getCurrentlyLoggedInUser(httpRequest);
        if (user == null) return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));
        DailyRateLimitService.LimitResult limit = rateLimitService.tryConsume(user.getId(), "mimick-pose");
        if (!limit.allowed) return rateLimited("mimick-pose", limit);
        try {
            String result = geminiService.mimickPoseByGemini(request);
            return ResponseEntity.ok(result);
        } catch (Exception e) {
            log.error("mimick-pose failed for user {}: {}", user.getId(), e.getMessage(), e);
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    // ── Remaining daily uses (for the frontend to show "2/day left" / disable buttons) ──
    @GetMapping("/usage-today")
    public ResponseEntity<?> usageToday(HttpServletRequest httpRequest) {
        UserJpa user = requestService.getCurrentlyLoggedInUser(httpRequest);
        if (user == null) return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));
        String[] tools = {"rate-outfit", "color-coherence", "ai-stylist", "shop-the-look",
            "virtual-try-on", "generate-model", "mimick-pose", "wardrobe-extract", "wardrobe-compose"};
        Map<String, Object> result = new java.util.HashMap<>();
        for (String tool : tools) {
            DailyRateLimitService.LimitResult l = rateLimitService.peek(user.getId(), tool);
            result.put(tool, Map.of("limit", l.limit, "usedToday", l.usedToday, "allowed", l.allowed));
        }
        return ResponseEntity.ok(result);
    }

    private ResponseEntity<?> rateLimited(String tool, DailyRateLimitService.LimitResult limit) {
        return ResponseEntity.status(429).body(Map.of(
            "error", "Daily limit reached for this tool. Come back tomorrow.",
            "tool", tool,
            "limitPerDay", limit.limit,
            "usedToday", limit.usedToday
        ));
    }

    // ── Shop request DTO ─────────────────────────────────────────────────────
    public static class ShopRequest {
        private String image_b64;
        private String occasion;
        private Long brandId;
        private String language;
        private boolean shopMode;
        private boolean imageGen;
        private String mode; // "shop" or "complete"

        public String getImage_b64() { return image_b64; }
        public void setImage_b64(String v) { this.image_b64 = v; }
        public String getOccasion() { return occasion; }
        public void setOccasion(String v) { this.occasion = v; }
        public Long getBrandId() { return brandId; }
        public void setBrandId(Long v) { this.brandId = v; }
        public String getLanguage() { return language; }
        public void setLanguage(String v) { this.language = v; }
        public boolean isShopMode() { return shopMode; }
        public void setShopMode(boolean v) { this.shopMode = v; }
        public boolean isImageGen() { return imageGen; }
        public void setImageGen(boolean v) { this.imageGen = v; }
        public String getMode() { return mode; }
        public void setMode(String v) { this.mode = v; }
    }
}
