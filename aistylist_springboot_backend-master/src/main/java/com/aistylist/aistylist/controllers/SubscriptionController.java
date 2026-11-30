package com.aistylist.aistylist.controllers;

import com.aistylist.aistylist.jpa.models.UserJpa;
import com.aistylist.aistylist.services.SubscriptionService;
import com.aistylist.aistylist.services.special.CustomHttpServletRequestService;
import jakarta.servlet.http.HttpServletRequest;
import lombok.AllArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.Map;

@RestController
@RequestMapping("/api/subscription")
@AllArgsConstructor
@CrossOrigin(origins="*", allowedHeaders="*")
public class SubscriptionController {

    private final SubscriptionService subscriptionService;
    private final CustomHttpServletRequestService requestService;

    @GetMapping("/my-plan")
    public ResponseEntity<?> getMyPlan(HttpServletRequest request) {
        try {
            UserJpa user = requestService.getCurrentlyLoggedInUser(request);
            if (user == null) return ResponseEntity.status(401).body(Map.of("error","Unauthorized"));
            return ResponseEntity.ok(subscriptionService.getPlanInfo(user));
        } catch (Exception e) { return ResponseEntity.badRequest().body(Map.of("error", e.getMessage())); }
    }

    @PostMapping("/style-dna")
    public ResponseEntity<?> saveStyleDna(@RequestBody Map<String, String> body, HttpServletRequest request) {
        try {
            UserJpa user = requestService.getCurrentlyLoggedInUser(request);
            if (user == null) return ResponseEntity.status(401).body(Map.of("error","Unauthorized"));
            return ResponseEntity.ok(subscriptionService.saveStyleDna(user, body.get("styleDna")));
        } catch (Exception e) { return ResponseEntity.badRequest().body(Map.of("error", e.getMessage())); }
    }

    @PostMapping("/wishlist/{itemId}")
    public ResponseEntity<?> toggleWishlist(@PathVariable Long itemId, HttpServletRequest request) {
        try {
            UserJpa user = requestService.getCurrentlyLoggedInUser(request);
            if (user == null) return ResponseEntity.status(401).body(Map.of("error","Unauthorized"));
            return ResponseEntity.ok(subscriptionService.toggleWishlist(user, itemId));
        } catch (Exception e) { return ResponseEntity.badRequest().body(Map.of("error", e.getMessage())); }
    }

    @GetMapping("/wishlist")
    public ResponseEntity<?> getWishlist(HttpServletRequest request) {
        try {
            UserJpa user = requestService.getCurrentlyLoggedInUser(request);
            if (user == null) return ResponseEntity.status(401).body(Map.of("error","Unauthorized"));
            return ResponseEntity.ok(Map.of("itemIds", subscriptionService.getWishlist(user)));
        } catch (Exception e) { return ResponseEntity.badRequest().body(Map.of("error", e.getMessage())); }
    }

    @GetMapping("/credit-packs")
    public ResponseEntity<?> getCreditPacks() {
        return ResponseEntity.ok(SubscriptionService.CREDIT_PACKS);
    }

    // Mock checkout — Stripe-ready
    @PostMapping("/checkout")
    public ResponseEntity<?> checkout(@RequestBody Map<String, Object> body, HttpServletRequest request) {
        try {
            UserJpa user = requestService.getCurrentlyLoggedInUser(request);
            if (user == null) return ResponseEntity.status(401).body(Map.of("error","Unauthorized"));
            String type = (String) body.get("type"); // "plan" or "credits"
            String planOrPack = (String) body.get("value");

            if ("credits".equals(type)) {
                Map<?,?> pack = (Map<?,?>) SubscriptionService.CREDIT_PACKS.get(planOrPack);
                if (pack == null) return ResponseEntity.badRequest().body(Map.of("error","Unknown credit pack"));
                return ResponseEntity.ok(Map.of(
                    "type", "credits", "pack", planOrPack, "details", pack,
                    "stripeReady", false,
                    "message", "Contact hello@chromora.com to purchase credits manually.",
                    "email", "hello@chromora.com"
                ));
            }

            record PlanDetails(String name, double price, String[] features) {}
            PlanDetails details = switch (planOrPack) {
                case "STYLE_PLUS" -> new PlanDetails("Style+", 9.99, new String[]{
                    "20 color harmony / day", "10 outfit ratings / day",
                    "15 Shop the Look (card) / day", "3 Shop the Look (image gen) / day",
                    "3 AI Stylist generations / day", "2 Virtual Try-Ons / day",
                    "30 saved looks", "Publish 1 outfit/month to community"
                });
                case "PRO" -> new PlanDetails("Pro", 19.99, new String[]{
                    "Unlimited color harmony & ratings",
                    "Unlimited Shop the Look (card)",
                    "10 Shop the Look (image gen) / day",
                    "10 AI Stylist generations / day",
                    "5 Virtual Try-Ons / day",
                    "2 Generate Model / day",
                    "Unlimited saved looks",
                    "Publish 3 outfits/month + contest entry"
                });
                default -> throw new RuntimeException("Unknown plan: " + planOrPack);
            };

            return ResponseEntity.ok(Map.of(
                "type", "plan", "plan", planOrPack,
                "name", details.name(), "price", details.price(),
                "features", details.features(),
                "stripeReady", false,
                "message", "Contact hello@chromora.com to upgrade manually.",
                "email", "hello@chromora.com"
            ));
        } catch (Exception e) { return ResponseEntity.badRequest().body(Map.of("error", e.getMessage())); }
    }

    // Admin endpoints
    @PostMapping("/admin/assign-plan")
    public ResponseEntity<?> assignPlan(@RequestBody Map<String, Object> body, HttpServletRequest request) {
        try {
            UserJpa admin = requestService.getCurrentlyLoggedInUser(request);
            if (admin == null || !"ADMIN".equals(admin.getRole()))
                return ResponseEntity.status(403).body(Map.of("error","Admin only"));
            Long userId = Long.valueOf(body.get("userId").toString());
            String plan = (String) body.get("plan");
            Integer days = body.get("durationDays") != null ? Integer.valueOf(body.get("durationDays").toString()) : null;
            return ResponseEntity.ok(subscriptionService.assignPlan(userId, plan, days));
        } catch (Exception e) { return ResponseEntity.badRequest().body(Map.of("error", e.getMessage())); }
    }

    @PostMapping("/admin/add-credits")
    public ResponseEntity<?> addCredits(@RequestBody Map<String, Object> body, HttpServletRequest request) {
        try {
            UserJpa admin = requestService.getCurrentlyLoggedInUser(request);
            if (admin == null || !"ADMIN".equals(admin.getRole()))
                return ResponseEntity.status(403).body(Map.of("error","Admin only"));
            Long userId = Long.valueOf(body.get("userId").toString());
            int amount = Integer.parseInt(body.get("amount").toString());
            return ResponseEntity.ok(subscriptionService.addCredits(userId, amount));
        } catch (Exception e) { return ResponseEntity.badRequest().body(Map.of("error", e.getMessage())); }
    }
}
