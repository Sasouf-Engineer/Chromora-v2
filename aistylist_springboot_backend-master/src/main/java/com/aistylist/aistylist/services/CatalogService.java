package com.aistylist.aistylist.services;

import com.aistylist.aistylist.dto.CatalogDtos.*;
import com.aistylist.aistylist.jpa.models.CatalogItemJpa;
import com.aistylist.aistylist.jpa.models.CatalogItemJpa.StockStatus;
import com.aistylist.aistylist.jpa.models.PartnerBrandJpa;
import com.aistylist.aistylist.jpa.models.SavedLookJpa;
import com.aistylist.aistylist.jpa.models.UserJpa;
import com.aistylist.aistylist.jpa.repoes.CatalogItemJpaRepo;
import com.aistylist.aistylist.jpa.repoes.PartnerBrandJpaRepo;
import com.aistylist.aistylist.jpa.repoes.SavedLookJpaRepo;
import com.aistylist.aistylist.jpa.repoes.UserJpaRepo;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class CatalogService {

    @Value("${frontend.url:http://localhost:4200}")
    private String frontendUrl;

    private final PartnerBrandJpaRepo brandRepo;
    private final CatalogItemJpaRepo itemRepo;
    private final SavedLookJpaRepo savedLookRepo;
    private final UserJpaRepo userRepo;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final EmailService emailService;

    // ─── ADMIN: Brand management ───────────────────────────────────────────────

    public PartnerBrandJpa createBrand(CreateBrandRequest req) {
        if (brandRepo.existsByContactEmail(req.getContactEmail()))
            throw new RuntimeException("A brand with this email already exists");
        if (brandRepo.existsByName(req.getName()))
            throw new RuntimeException("A brand with this name already exists");

        PartnerBrandJpa brand = PartnerBrandJpa.builder()
                .name(req.getName())
                .logoUrl(req.getLogoUrl())
                .website(req.getWebsite())
                .contactEmail(req.getContactEmail())
                .hashedPassword(passwordEncoder.encode(req.getPassword()))
                .plan(req.getPlan() != null ? req.getPlan() : PartnerBrandJpa.BrandPlan.STARTER)
                .status(PartnerBrandJpa.BrandStatus.PENDING)
                .build();
        return brandRepo.save(brand);
    }

    public List<PartnerBrandJpa> getAllBrands() {
        return brandRepo.findAll();
    }

    public PartnerBrandJpa getBrand(Long id) {
        return brandRepo.findById(id).orElseThrow(() -> new RuntimeException("Brand not found"));
    }

    public PartnerBrandJpa updateBrand(Long id, UpdateBrandRequest req) {
        PartnerBrandJpa brand = getBrand(id);
        if (req.getName() != null) brand.setName(req.getName());
        if (req.getLogoUrl() != null) brand.setLogoUrl(req.getLogoUrl());
        if (req.getWebsite() != null) brand.setWebsite(req.getWebsite());
        if (req.getPlan() != null) brand.setPlan(req.getPlan());
        if (req.getStatus() != null) brand.setStatus(req.getStatus());
        return brandRepo.save(brand);
    }

    public void deleteBrand(Long id) {
        brandRepo.deleteById(id);
    }

    // ─── BRAND PORTAL: Login ───────────────────────────────────────────────────

    public Map<String, Object> brandLogin(BrandLoginRequest req) {
        PartnerBrandJpa brand = brandRepo.findByContactEmail(req.getContactEmail())
                .orElseThrow(() -> new RuntimeException("Invalid credentials"));
        if (!passwordEncoder.matches(req.getPassword(), brand.getHashedPassword()))
            throw new RuntimeException("Invalid credentials");
        if (brand.getStatus() != PartnerBrandJpa.BrandStatus.ACTIVE)
            throw new RuntimeException("Your brand account is not yet active. Please contact Chromora support.");

        // Generate a simple token using brand email as subject
        String token = jwtService.generateBrandToken(brand.getContactEmail(), brand.getId());
        Map<String, Object> result = new HashMap<>();
        result.put("token", token);
        result.put("brandId", brand.getId());
        result.put("brandName", brand.getName());
        result.put("plan", brand.getPlan().name());
        return result;
    }

    // ─── CATALOG: Items ───────────────────────────────────────────────────────

    public CatalogItemJpa createItem(CreateItemRequest req) {
        PartnerBrandJpa brand = getBrand(req.getBrandId());
        CatalogItemJpa item = CatalogItemJpa.builder()
                .brand(brand)
                .name(req.getName())
                .category(req.getCategory())
                .color(req.getColor())
                .price(req.getPrice())
                .buyUrl(req.getBuyUrl())
                .imageUrl(req.getImageUrl())
                .stockStatus(req.getStockStatus() != null ? req.getStockStatus() : StockStatus.IN_STOCK)
                .stockCount(req.getStockCount())
                .active(true)
                .build();
        return itemRepo.save(item);
    }

    public List<CatalogItemJpa> getItemsByBrand(Long brandId) {
        return itemRepo.findByBrandId(brandId);
    }

    public List<CatalogItemJpa> getAllActiveItems() {
        return itemRepo.findByActiveTrueAndStockStatusNot(StockStatus.OUT_OF_STOCK);
    }

    public CatalogItemJpa updateItem(Long id, UpdateItemRequest req) {
        CatalogItemJpa item = itemRepo.findById(id)
                .orElseThrow(() -> new RuntimeException("Item not found"));
        if (req.getName() != null) item.setName(req.getName());
        if (req.getCategory() != null) item.setCategory(req.getCategory());
        if (req.getColor() != null) item.setColor(req.getColor());
        item.setPrice(req.getPrice() > 0 ? req.getPrice() : item.getPrice());
        if (req.getBuyUrl() != null) item.setBuyUrl(req.getBuyUrl());
        if (req.getImageUrl() != null) item.setImageUrl(req.getImageUrl());
        if (req.getStockStatus() != null) {
            item.setStockStatus(req.getStockStatus());
            // Auto-hide out of stock items
            if (req.getStockStatus() == StockStatus.OUT_OF_STOCK) item.setActive(false);
        }
        item.setStockCount(req.getStockCount());
        item.setActive(req.isActive());
        return itemRepo.save(item);
    }

    public void deleteItem(Long id) {
        itemRepo.deleteById(id);
    }

    public void recordBuyClick(Long itemId) {
        itemRepo.findById(itemId).ifPresent(item -> {
            item.setBuyClicks(item.getBuyClicks() + 1);
            itemRepo.save(item);
        });
    }

    // ─── Catalog for AI (returns formatted context string) ────────────────────

    public String buildCatalogContext(Long brandId) {
        List<CatalogItemJpa> items;
        if (brandId != null) {
            items = itemRepo.findByActiveTrueAndStockStatusNot(StockStatus.OUT_OF_STOCK)
                    .stream().filter(i -> i.getBrand().getId().equals(brandId))
                    .collect(Collectors.toList());
        } else {
            items = itemRepo.findByActiveTrueAndStockStatusNot(StockStatus.OUT_OF_STOCK);
        }

        if (items.isEmpty()) return "";

        StringBuilder sb = new StringBuilder();
        sb.append("AVAILABLE ITEMS FROM PARTNER BRANDS (use ONLY these for shop mode):\n\n");

        Map<String, List<CatalogItemJpa>> byCategory = items.stream()
                .collect(Collectors.groupingBy(i -> i.getCategory().name()));

        byCategory.forEach((cat, catItems) -> {
            sb.append("--- ").append(cat).append(" ---\n");
            catItems.forEach(item -> {
                sb.append(String.format("ID:%d | %s | Brand: %s | $%.2f | Stock: %s\n",
                        item.getId(), item.getName(), item.getBrand().getName(),
                        item.getPrice(), item.getStockStatus().name()));
            });
            sb.append("\n");
        });

        sb.append("\nIMPORTANT: Return a JSON block at the END of your response with this exact format:\n");
        sb.append("```json\n{\"items\":[{\"id\":ITEM_ID,\"category\":\"TOP\",\"name\":\"item name\",\"brand\":\"brand name\",\"price\":0.00}]}\n```\n");
        sb.append("Pick the best matching item per category. Only include categories you actually styled.\n");

        return sb.toString();
    }

    public List<CatalogItemJpa> getItemsByIds(List<Long> ids) {
        return itemRepo.findAllById(ids);
    }

    // ─── Saved Looks ──────────────────────────────────────────────────────────

    public SavedLookJpa saveLook(Long userId, SaveLookRequest req) {
        UserJpa user = userRepo.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        // Increment timesFeatures on used items
        if (req.getItemIds() != null && !req.getItemIds().isEmpty()) {
            req.getItemIds().forEach(itemId ->
                itemRepo.findById(itemId).ifPresent(item -> {
                    item.setTimesFeatures(item.getTimesFeatures() + 1);
                    itemRepo.save(item);
                })
            );
        }

        String itemIdsStr = req.getItemIds() != null
                ? req.getItemIds().stream().map(String::valueOf).collect(Collectors.joining(","))
                : "";

        SavedLookJpa look = SavedLookJpa.builder()
                .user(user)
                .occasion(req.getOccasion())
                .mode(req.getMode())
                .generatedImageB64(req.getGeneratedImageB64())
                .report(req.getReport())
                .itemIds(itemIdsStr)
                .build();
        return savedLookRepo.save(look);
    }

    public List<Map<String, Object>> getSavedLooks(Long userId) {
        List<SavedLookJpa> looks = savedLookRepo.findByUserIdOrderByCreatedAtDesc(userId);
        return looks.stream().map(look -> {
            Map<String, Object> m = new HashMap<>();
            m.put("id", look.getId());
            m.put("occasion", look.getOccasion());
            m.put("mode", look.getMode());
            m.put("generatedImageB64", look.getGeneratedImageB64());
            m.put("report", look.getReport());
            m.put("createdAt", look.getCreatedAt());

            // Resolve items
            if (look.getItemIds() != null && !look.getItemIds().isBlank()) {
                List<Long> ids = Arrays.stream(look.getItemIds().split(","))
                        .map(Long::parseLong).collect(Collectors.toList());
                List<CatalogItemJpa> items = itemRepo.findAllById(ids);
                m.put("items", items.stream().map(this::itemToMap).collect(Collectors.toList()));
            } else {
                m.put("items", List.of());
            }
            return m;
        }).collect(Collectors.toList());
    }

    public void deleteSavedLook(Long lookId, Long userId) {
        SavedLookJpa look = savedLookRepo.findById(lookId)
                .orElseThrow(() -> new RuntimeException("Look not found"));
        if (look.getUser().getId() != userId)
            throw new RuntimeException("Unauthorized");
        savedLookRepo.delete(look);
    }

    // ─── Analytics for brand portal ──────────────────────────────────────────

    public Map<String, Object> getBrandAnalytics(Long brandId) {
        List<CatalogItemJpa> items = itemRepo.findByBrandId(brandId);
        long totalItems = items.size();
        long activeItems = items.stream().filter(CatalogItemJpa::isActive).count();
        long lowStock = items.stream().filter(i -> i.getStockStatus() == StockStatus.LOW_STOCK).count();
        long outOfStock = items.stream().filter(i -> i.getStockStatus() == StockStatus.OUT_OF_STOCK).count();
        long totalFeatured = items.stream().mapToLong(CatalogItemJpa::getTimesFeatures).sum();
        long totalClicks = items.stream().mapToLong(CatalogItemJpa::getBuyClicks).sum();
        double referralValue = items.stream().mapToDouble(i -> i.getBuyClicks() * i.getPrice()).sum();

        List<Map<String, Object>> topItems = items.stream()
                .sorted(Comparator.comparingLong(CatalogItemJpa::getBuyClicks).reversed())
                .limit(5)
                .map(this::itemToMap)
                .collect(Collectors.toList());

        Map<String, Object> result = new HashMap<>();
        result.put("totalItems", totalItems);
        result.put("activeItems", activeItems);
        result.put("lowStock", lowStock);
        result.put("outOfStock", outOfStock);
        result.put("totalFeatured", totalFeatured);
        result.put("totalClicks", totalClicks);
        result.put("referralValue", referralValue);
        result.put("topItems", topItems);
        result.put("allItems", items.stream().map(this::itemToMap).collect(Collectors.toList()));
        return result;
    }

    public Map<String, Object> getAdminStats() {
        List<PartnerBrandJpa> brands = brandRepo.findAll();
        List<CatalogItemJpa> items = itemRepo.findAll();
        long totalFeatured = items.stream().mapToLong(CatalogItemJpa::getTimesFeatures).sum();
        double referralValue = items.stream().mapToDouble(i -> i.getBuyClicks() * i.getPrice()).sum();

        Map<String, Object> result = new HashMap<>();
        result.put("totalBrands", brands.size());
        result.put("totalItems", items.size());
        result.put("totalFeatured", totalFeatured);
        result.put("referralValue", referralValue);
        result.put("brands", brands.stream().map(this::brandToMap).collect(Collectors.toList()));
        return result;
    }

    public Map<String, Object> itemToMapPublic(CatalogItemJpa item) {
        return itemToMap(item);
    }

    private Map<String, Object> itemToMap(CatalogItemJpa item) {
        Map<String, Object> m = new HashMap<>();
        m.put("id", item.getId());
        m.put("name", item.getName());
        m.put("category", item.getCategory().name());
        m.put("color", item.getColor());
        m.put("price", item.getPrice());
        m.put("buyUrl", item.getBuyUrl());
        m.put("imageUrl", item.getImageUrl());
        m.put("stockStatus", item.getStockStatus().name());
        m.put("active", item.isActive());
        m.put("timesFeatures", item.getTimesFeatures());
        m.put("buyClicks", item.getBuyClicks());
        m.put("brandId", item.getBrand().getId());
        m.put("brandName", item.getBrand().getName());
        m.put("brandLogoUrl", item.getBrand().getLogoUrl());
        return m;
    }

    private Map<String, Object> brandToMap(PartnerBrandJpa brand) {
        Map<String, Object> m = new HashMap<>();
        m.put("id", brand.getId());
        m.put("name", brand.getName());
        m.put("logoUrl", brand.getLogoUrl());
        m.put("website", brand.getWebsite());
        m.put("contactEmail", brand.getContactEmail());
        m.put("plan", brand.getPlan().name());
        m.put("status", brand.getStatus().name());
        m.put("createdAt", brand.getCreatedAt());
        long itemCount = itemRepo.findByBrandId(brand.getId()).size();
        m.put("itemCount", itemCount);
        return m;
    }

    // ─── AsMap convenience wrappers (used by controllers) ────────────────────

    public List<Map<String, Object>> getAllBrandsAsMap() {
        return brandRepo.findAll().stream().map(this::brandToMap).collect(Collectors.toList());
    }

    public List<Map<String, Object>> getAllItemsAsMap() {
        return itemRepo.findAll().stream().map(this::itemToMap).collect(Collectors.toList());
    }

    public List<Map<String, Object>> getItemsByBrandAsMap(Long brandId) {
        return itemRepo.findByBrandId(brandId).stream().map(this::itemToMap).collect(Collectors.toList());
    }

    public Map<String, Object> createItemAsMap(CreateItemRequest req) {
        return itemToMap(createItem(req));
    }

    public Map<String, Object> updateItemAsMap(Long id, UpdateItemRequest req) {
        return itemToMap(updateItem(id, req));
    }


    // ─── Team management ─────────────────────────────────────────────────────

    public Map<String, Object> inviteTeamMember(Long brandId, String email) {
        PartnerBrandJpa brand = getBrand(brandId);

        // Check limit
        int limit = brand.getIncludedUserAccounts();
        long currentCount = userRepo.countByLinkedBrandId(brandId);
        if (currentCount >= limit)
            throw new RuntimeException("Team account limit reached for your plan (" + limit + " accounts). Upgrade to add more.");

        // Check if user already exists
        Optional<UserJpa> existingUser = userRepo.findByEmail(email);
        if (existingUser.isPresent()) {
            UserJpa user = existingUser.get();
            user.setLinkedBrandId(brandId);
            // Assign plan based on brand plan
            String userPlan = brand.getPlan() == PartnerBrandJpa.BrandPlan.PARTNER ? "PRO" : "STYLE_PLUS";
            user.setPlan(userPlan);
            userRepo.save(user);
            return Map.of("message", "Existing user " + email + " linked to your brand with " + userPlan + " access.");
        }

        // User doesn't exist - send invitation email
        try {
            String userPlan = brand.getPlan() == PartnerBrandJpa.BrandPlan.PARTNER ? "Pro" : "Style+";
            emailService.sendEmail(email, "You've been invited to Chromora by " + brand.getName(),
                "You've been invited to join Chromora with " + userPlan + " access by " + brand.getName() + ". Register at: " + frontendUrl + " using this email address, then notify " + brand.getContactEmail() + " to activate your team access.");
        } catch (Exception e) {
            // Don't fail if email fails
        }
        return Map.of("message", "Invitation sent to " + email);
    }

    public List<Map<String, Object>> getTeamMembers(Long brandId) {
        return userRepo.findByLinkedBrandId(brandId).stream()
            .map(u -> {
                Map<String, Object> m = new HashMap<>();
                m.put("email", u.getEmail());
                m.put("username", u.getUsername());
                m.put("plan", u.getPlan());
                m.put("status", u.isActive() ? "Active" : "Pending");
                return m;
            }).collect(Collectors.toList());
    }
    // ─── Structured catalog JSON for AI outfit selection (Shop Brands / Complete My Look) ─────
    // Returns a compact JSON array of eligible items. Gemini is asked to reply with
    // strict structured output (item IDs only) referencing THESE ids — no free-text guessing.
    public List<CatalogItemJpa> getEligibleItems(Long brandId) {
        List<CatalogItemJpa> items = brandId != null
                ? itemRepo.findByBrandId(brandId)
                : itemRepo.findAll();
        return items.stream()
                .filter(i -> i.isActive() && i.getStockStatus() != StockStatus.OUT_OF_STOCK)
                .collect(Collectors.toList());
    }

    public String buildCatalogItemsJson(Long brandId) {
        List<CatalogItemJpa> items = getEligibleItems(brandId);
        StringBuilder sb = new StringBuilder("[");
        for (int i = 0; i < items.size(); i++) {
            CatalogItemJpa it = items.get(i);
            if (i > 0) sb.append(",");
            sb.append(String.format(
                "{\"id\":%d,\"name\":%s,\"category\":\"%s\",\"color\":%s,\"price\":%.2f,\"brand\":%s}",
                it.getId(),
                jsonStr(it.getName()),
                it.getCategory().name(),
                jsonStr(it.getColor()),
                it.getPrice(),
                jsonStr(it.getBrand().getName())
            ));
        }
        sb.append("]");
        return sb.toString();
    }

    private String jsonStr(String s) {
        if (s == null) return "null";
        return "\"" + s.replace("\\", "\\\\").replace("\"", "\\\"") + "\"";
    }

}
