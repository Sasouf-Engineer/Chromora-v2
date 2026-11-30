package com.aistylist.aistylist.controllers;

import com.aistylist.aistylist.dto.CatalogDtos.*;
import com.aistylist.aistylist.jpa.models.UserJpa;
import com.aistylist.aistylist.services.CatalogService;
import com.aistylist.aistylist.services.special.CustomHttpServletRequestService;
import jakarta.servlet.http.HttpServletRequest;
import lombok.AllArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.Map;

@RestController
@RequestMapping("/api/catalog")
@AllArgsConstructor
@CrossOrigin(origins = "*", allowedHeaders = "*")
public class CatalogController {

    private final CatalogService catalogService;
    private final CustomHttpServletRequestService requestService;

    @GetMapping("/brands")
    public ResponseEntity<?> getActiveBrands() {
        try {
            return ResponseEntity.ok(catalogService.getAllBrandsAsMap().stream()
                .filter(b -> "ACTIVE".equals(b.get("status")))
                .toList());
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @GetMapping("/items")
    public ResponseEntity<?> getActiveItems() {
        try {
            return ResponseEntity.ok(catalogService.getAllActiveItems().stream()
                .map(item -> {
                    java.util.Map<String, Object> m = new java.util.HashMap<>();
                    m.put("id", item.getId());
                    m.put("name", item.getName());
                    m.put("category", item.getCategory().name());
                    m.put("price", item.getPrice());
                    m.put("buyUrl", item.getBuyUrl());
                    m.put("imageUrl", item.getImageUrl());
                    m.put("stockStatus", item.getStockStatus().name());
                    m.put("brandId", item.getBrand().getId());
                    m.put("brandName", item.getBrand().getName());
                    m.put("brandLogoUrl", item.getBrand().getLogoUrl());
                    return m;
                }).toList());
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping("/items/click")
    public ResponseEntity<?> recordClick(@RequestBody RecordClickRequest req) {
        try {
            catalogService.recordBuyClick(req.getItemId());
            return ResponseEntity.ok(Map.of("message", "Click recorded"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping("/looks")
    public ResponseEntity<?> saveLook(@RequestBody SaveLookRequest req, HttpServletRequest request) {
        try {
            UserJpa user = requestService.getCurrentlyLoggedInUser(request);
            if (user == null) return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));
            return ResponseEntity.ok(catalogService.saveLook(user.getId(), req));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @GetMapping("/looks")
    public ResponseEntity<?> getSavedLooks(HttpServletRequest request) {
        try {
            UserJpa user = requestService.getCurrentlyLoggedInUser(request);
            if (user == null) return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));
            return ResponseEntity.ok(catalogService.getSavedLooks(user.getId()));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @DeleteMapping("/looks/{id}")
    public ResponseEntity<?> deleteLook(@PathVariable Long id, HttpServletRequest request) {
        try {
            UserJpa user = requestService.getCurrentlyLoggedInUser(request);
            if (user == null) return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));
            catalogService.deleteSavedLook(id, user.getId());
            return ResponseEntity.ok(Map.of("message", "Look deleted"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }
}
