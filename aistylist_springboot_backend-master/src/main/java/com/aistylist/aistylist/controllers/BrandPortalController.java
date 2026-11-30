package com.aistylist.aistylist.controllers;

import com.aistylist.aistylist.dto.CatalogDtos.*;
import com.aistylist.aistylist.services.CatalogService;
import com.aistylist.aistylist.services.JwtService;
import jakarta.servlet.http.HttpServletRequest;
import lombok.AllArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.Map;

@RestController
@RequestMapping("/api/brand-portal")
@AllArgsConstructor
@CrossOrigin(origins = "*", allowedHeaders = "*")
public class BrandPortalController {

    private final CatalogService catalogService;
    private final JwtService jwtService;

    private Long extractBrandId(HttpServletRequest request) {
        String auth = request.getHeader("Authorization");
        if (auth == null || !auth.startsWith("Bearer "))
            throw new RuntimeException("Brand token required");
        String token = auth.substring(7);
        if (!jwtService.isBrandToken(token))
            throw new RuntimeException("Invalid brand token");
        return jwtService.extractBrandIdFromToken(token);
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody BrandLoginRequest req) {
        try {
            Map<String, Object> loginResult = catalogService.brandLogin(req);
        return ResponseEntity.ok(loginResult);
        } catch (Exception e) {
            return ResponseEntity.status(401).body(Map.of("error", e.getMessage()));
        }
    }

    @GetMapping("/dashboard")
    public ResponseEntity<?> getDashboard(HttpServletRequest request) {
        try {
            Long brandId = extractBrandId(request);
            return ResponseEntity.ok(catalogService.getBrandAnalytics(brandId));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @GetMapping("/items")
    public ResponseEntity<?> getMyItems(HttpServletRequest request) {
        try {
            Long brandId = extractBrandId(request);
            return ResponseEntity.ok(catalogService.getItemsByBrandAsMap(brandId));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping("/items")
    public ResponseEntity<?> addItem(@RequestBody CreateItemRequest req, HttpServletRequest request) {
        try {
            Long brandId = extractBrandId(request);
            req.setBrandId(brandId);
            return ResponseEntity.ok(catalogService.createItemAsMap(req));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @PutMapping("/items/{id}")
    public ResponseEntity<?> updateItem(@PathVariable Long id, @RequestBody UpdateItemRequest req, HttpServletRequest request) {
        try {
            extractBrandId(request);
            return ResponseEntity.ok(catalogService.updateItemAsMap(id, req));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @DeleteMapping("/items/{id}")
    public ResponseEntity<?> deleteItem(@PathVariable Long id, HttpServletRequest request) {
        try {
            extractBrandId(request);
            catalogService.deleteItem(id);
            return ResponseEntity.ok(Map.of("message", "Item deleted"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping("/invite")
    public ResponseEntity<?> inviteTeamMember(@RequestBody Map<String, String> body, HttpServletRequest request) {
        try {
            Long brandId = extractBrandId(request);
            String email = body.get("email");
            if (email == null || email.isBlank())
                return ResponseEntity.badRequest().body(Map.of("error", "Email is required"));
            return ResponseEntity.ok(catalogService.inviteTeamMember(brandId, email));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @GetMapping("/team")
    public ResponseEntity<?> getTeamMembers(HttpServletRequest request) {
        try {
            Long brandId = extractBrandId(request);
            return ResponseEntity.ok(catalogService.getTeamMembers(brandId));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @GetMapping("/analytics")
    public ResponseEntity<?> getAnalytics(HttpServletRequest request) {
        try {
            Long brandId = extractBrandId(request);
            return ResponseEntity.ok(catalogService.getBrandAnalytics(brandId));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }
}
