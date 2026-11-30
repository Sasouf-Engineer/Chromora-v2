package com.aistylist.aistylist.controllers;

import com.aistylist.aistylist.jpa.models.UserJpa;
import com.aistylist.aistylist.services.CommunityService;
import com.aistylist.aistylist.services.SubscriptionService;
import com.aistylist.aistylist.services.special.CustomHttpServletRequestService;
import jakarta.servlet.http.HttpServletRequest;
import lombok.AllArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/community")
@AllArgsConstructor
public class CommunityController {

    private final CommunityService communityService;
    private final SubscriptionService subscriptionService;
    private final CustomHttpServletRequestService requestService;

    // ─── Feed (public) ────────────────────────────────────────────────────────

    @GetMapping("/feed")
    public ResponseEntity<?> getFeed(
            @RequestParam(defaultValue = "recent") String sort,
            @RequestParam(required = false) String occasion,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "12") int size,
            HttpServletRequest request) {
        try {
            UserJpa user = requestService.getCurrentlyLoggedInUser(request);
            Long userId = user != null ? user.getId() : null;
            return ResponseEntity.ok(communityService.getFeed(sort, occasion, page, size, userId));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @GetMapping("/leaderboard")
    public ResponseEntity<?> getLeaderboard() {
        try {
            return ResponseEntity.ok(communityService.getLeaderboard());
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // ─── Publish ──────────────────────────────────────────────────────────────

    @PostMapping("/publish")
    public ResponseEntity<?> publish(@RequestBody Map<String, Object> body, HttpServletRequest request) {
        try {
            UserJpa user = requestService.getCurrentlyLoggedInUser(request);
            if (user == null) return ResponseEntity.status(401).body("Unauthorized");

            String outfitName = (String) body.get("outfitName");
            String occasion = (String) body.get("occasion");
            String mode = (String) body.get("mode");
            String imageB64 = (String) body.get("imageB64");
            String report = (String) body.get("report");

            @SuppressWarnings("unchecked")
            List<Integer> rawIds = (List<Integer>) body.getOrDefault("itemIds", List.of());
            List<Long> itemIds = rawIds.stream().map(Long::valueOf).toList();

            // Check subscription allows publishing
        Map<String, Object> check = subscriptionService.checkPublish(user);
        if (!(boolean) check.get("allowed")) {
            return ResponseEntity.status(403).body(Map.of("error", check.get("reason")));
        }
        return ResponseEntity.ok(communityService.publishOutfit(
                user, outfitName, occasion, mode, imageB64, report, itemIds));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // ─── Like ─────────────────────────────────────────────────────────────────

    @PostMapping("/{id}/like")
    public ResponseEntity<?> toggleLike(@PathVariable Long id, HttpServletRequest request) {
        try {
            UserJpa user = requestService.getCurrentlyLoggedInUser(request);
            if (user == null) return ResponseEntity.status(401).body("Unauthorized");
            return ResponseEntity.ok(communityService.toggleLike(user, id));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // ─── Delete ───────────────────────────────────────────────────────────────

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteOutfit(@PathVariable Long id, HttpServletRequest request) {
        try {
            UserJpa user = requestService.getCurrentlyLoggedInUser(request);
            if (user == null) return ResponseEntity.status(401).body("Unauthorized");
            boolean isAdmin = "ADMIN".equals(user.getRole());
            communityService.deleteOutfit(id, user.getId(), isAdmin);
            return ResponseEntity.ok(Map.of("message", "Outfit removed"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // ─── Rating ───────────────────────────────────────────────────────────────

    @PostMapping("/rate")
    public ResponseEntity<?> submitRating(@RequestBody Map<String, Object> body, HttpServletRequest request) {
        try {
            UserJpa user = requestService.getCurrentlyLoggedInUser(request);
            if (user == null) return ResponseEntity.status(401).body("Unauthorized");
            int stars = (int) body.get("stars");
            String occasion = (String) body.get("occasion");
            String styleKeywords = (String) body.getOrDefault("styleKeywords", "");
            String mode = (String) body.getOrDefault("mode", "free");
            return ResponseEntity.ok(communityService.submitRating(user, stars, occasion, styleKeywords, mode));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // ─── Trend report (brands) ────────────────────────────────────────────────

    @GetMapping("/trend-report")
    public ResponseEntity<?> getTrendReport(HttpServletRequest request) {
        try {
            return ResponseEntity.ok(communityService.getTrendReport());
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }
}
