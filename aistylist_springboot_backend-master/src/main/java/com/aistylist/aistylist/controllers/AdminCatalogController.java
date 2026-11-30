package com.aistylist.aistylist.controllers;

import com.aistylist.aistylist.dto.CatalogDtos.*;
import com.aistylist.aistylist.services.CatalogService;
import com.aistylist.aistylist.services.special.CustomHttpServletRequestService;
import com.aistylist.aistylist.jpa.models.UserJpa;
import jakarta.servlet.http.HttpServletRequest;
import lombok.AllArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/catalog")
@AllArgsConstructor
@CrossOrigin(origins = "*", allowedHeaders = "*")
public class AdminCatalogController {

    private final CatalogService catalogService;
    private final CustomHttpServletRequestService requestService;

    private UserJpa getAdminOrThrow(HttpServletRequest request) {
        UserJpa user = requestService.getCurrentlyLoggedInUser(request);
        if (user == null) throw new RuntimeException("Authentication required");
        if (!"ADMIN".equals(user.getRole())) throw new RuntimeException("Admin access required");
        return user;
    }

    @GetMapping("/stats")
    public ResponseEntity<?> getStats(HttpServletRequest request) {
        try { getAdminOrThrow(request); return ResponseEntity.ok(catalogService.getAdminStats()); }
        catch (Exception e) { return ResponseEntity.status(403).body(Map.of("error", e.getMessage())); }
    }

    @GetMapping("/brands")
    public ResponseEntity<?> getAllBrands(HttpServletRequest request) {
        try { getAdminOrThrow(request); return ResponseEntity.ok(catalogService.getAllBrandsAsMap()); }
        catch (Exception e) { return ResponseEntity.status(403).body(Map.of("error", e.getMessage())); }
    }

    @PostMapping("/brands")
    public ResponseEntity<?> createBrand(@RequestBody CreateBrandRequest req, HttpServletRequest request) {
        try { getAdminOrThrow(request); return ResponseEntity.ok(catalogService.createBrand(req)); }
        catch (Exception e) { return ResponseEntity.badRequest().body(Map.of("error", e.getMessage())); }
    }

    @PutMapping("/brands/{id}")
    public ResponseEntity<?> updateBrand(@PathVariable Long id, @RequestBody UpdateBrandRequest req, HttpServletRequest request) {
        try { getAdminOrThrow(request); return ResponseEntity.ok(catalogService.updateBrand(id, req)); }
        catch (Exception e) { return ResponseEntity.badRequest().body(Map.of("error", e.getMessage())); }
    }

    @DeleteMapping("/brands/{id}")
    public ResponseEntity<?> deleteBrand(@PathVariable Long id, HttpServletRequest request) {
        try { getAdminOrThrow(request); catalogService.deleteBrand(id); return ResponseEntity.ok(Map.of("message", "Brand deleted")); }
        catch (Exception e) { return ResponseEntity.badRequest().body(Map.of("error", e.getMessage())); }
    }

    @GetMapping("/items")
    public ResponseEntity<?> getAllItems(HttpServletRequest request) {
        try { getAdminOrThrow(request); return ResponseEntity.ok(catalogService.getAllItemsAsMap()); }
        catch (Exception e) { return ResponseEntity.status(403).body(Map.of("error", e.getMessage())); }
    }

    @GetMapping("/brands/{brandId}/items")
    public ResponseEntity<?> getItemsByBrand(@PathVariable Long brandId, HttpServletRequest request) {
        try { getAdminOrThrow(request); return ResponseEntity.ok(catalogService.getItemsByBrandAsMap(brandId)); }
        catch (Exception e) { return ResponseEntity.status(403).body(Map.of("error", e.getMessage())); }
    }

    @PostMapping("/items")
    public ResponseEntity<?> createItem(@RequestBody CreateItemRequest req, HttpServletRequest request) {
        try { getAdminOrThrow(request); return ResponseEntity.ok(catalogService.createItemAsMap(req)); }
        catch (Exception e) { return ResponseEntity.badRequest().body(Map.of("error", e.getMessage())); }
    }

    @PutMapping("/items/{id}")
    public ResponseEntity<?> updateItem(@PathVariable Long id, @RequestBody UpdateItemRequest req, HttpServletRequest request) {
        try { getAdminOrThrow(request); return ResponseEntity.ok(catalogService.updateItemAsMap(id, req)); }
        catch (Exception e) { return ResponseEntity.badRequest().body(Map.of("error", e.getMessage())); }
    }

    @DeleteMapping("/items/{id}")
    public ResponseEntity<?> deleteItem(@PathVariable Long id, HttpServletRequest request) {
        try { getAdminOrThrow(request); catalogService.deleteItem(id); return ResponseEntity.ok(Map.of("message", "Item deleted")); }
        catch (Exception e) { return ResponseEntity.badRequest().body(Map.of("error", e.getMessage())); }
    }
}
