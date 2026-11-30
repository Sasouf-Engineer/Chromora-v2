package com.aistylist.aistylist.services;

import com.aistylist.aistylist.jpa.models.UserJpa;
import com.aistylist.aistylist.jpa.repoes.UserJpaRepo;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.*;

@Service
@RequiredArgsConstructor
public class SubscriptionService {

    private final UserJpaRepo userRepo;

    // ─── Plan limits (no truly unlimited for paid features) ─────────────────
    public record PlanLimits(
        int colorHarmony, int rateOutfit,
        int shopCard, int shopImage,
        int aiStylist, int tryOn, int generateModel,
        int savedLooks,      // -1 = unlimited (no cost)
        int monthlyPublishes,
        boolean canEnterContest,
        boolean shopImageEnabled, boolean tryOnEnabled, boolean generateModelEnabled
    ) {}

    private static final Map<String, PlanLimits> LIMITS = Map.of(
        // colorH, rate, shopCard, shopImg, stylist, tryOn, model, saved, publish, contest, shopImgEn, tryOnEn, modelEn
        "FREE",       new PlanLimits(3,  2,  3,  0,  0,  0, 0,  5,  0, false, false, false, false),
        "STYLE_PLUS", new PlanLimits(20, 10, 15, 3,  3,  2, 0,  30, 1, true,  true,  true,  false),
        "PRO",        new PlanLimits(50, 30, 40, 15, 10, 5, 3, -1,  3, true,  true,  true,  true),
        "PAYG",       new PlanLimits(5,  3,  5,  0,  0,  0, 0,  10, 0, false, false, false, false)
    );

    public static final Map<String, Integer> CREDIT_COSTS = Map.of(
        "AI_STYLIST", 2, "SHOP_IMAGE", 2, "TRY_ON", 3, "GENERATE_MODEL", 4
    );

    public static final Map<String, Object> CREDIT_PACKS = Map.of(
        "PACK_20",  Map.of("credits", 20,  "price", 4.99,  "label", "Starter Pack"),
        "PACK_50",  Map.of("credits", 50,  "price", 9.99,  "label", "Value Pack"),
        "PACK_120", Map.of("credits", 120, "price", 19.99, "label", "Pro Pack")
    );

    public PlanLimits getLimits(String plan) {
        return LIMITS.getOrDefault(plan, LIMITS.get("FREE"));
    }

    // ─── Daily reset ─────────────────────────────────────────────────────────
    private UserJpa resetIfNewDay(UserJpa user) {
        long startOfToday = LocalDate.now(ZoneOffset.UTC)
            .atStartOfDay(ZoneOffset.UTC).toInstant().toEpochMilli();
        if (user.getLastUsageReset() == null || user.getLastUsageReset() < startOfToday) {
            user.setDailyStylistUses(0);    user.setDailyTryonUses(0);
            user.setDailyModelUses(0);      user.setDailyShopCardUses(0);
            user.setDailyShopImageUses(0);  user.setDailyRateUses(0);
            user.setDailyColorUses(0);
            user.setLastUsageReset(startOfToday);
            userRepo.save(user);
        }
        return user;
    }

    private UserJpa resetIfNewMonth(UserJpa user) {
        long monthStart = LocalDate.now(ZoneOffset.UTC).withDayOfMonth(1)
            .atStartOfDay(ZoneOffset.UTC).toInstant().toEpochMilli();
        if (user.getLastPublishReset() == null || user.getLastPublishReset() < monthStart) {
            user.setMonthlyPublishes(0);
            user.setLastPublishReset(monthStart);
            userRepo.save(user);
        }
        return user;
    }

    // ─── Helpers ─────────────────────────────────────────────────────────────
    private Map<String, Object> allow(int used, int limit) {
        return Map.of("allowed", true, "remaining", Math.max(0, limit == -1 ? 9999 : limit - used),
            "unlimited", limit == -1);
    }
    private Map<String, Object> deny(String reason) {
        return Map.of("allowed", false, "reason", reason, "upgradeRequired", true);
    }

    // ─── Feature checks ──────────────────────────────────────────────────────
    public Map<String, Object> checkColorHarmony(UserJpa user) {
        user = resetIfNewDay(user);
        PlanLimits l = getLimits(user.getPlan());
        if (user.getDailyColorUses() >= l.colorHarmony())
            return deny("Daily color harmony limit of " + l.colorHarmony() + " reached. Upgrade for more.");
        user.setDailyColorUses(user.getDailyColorUses() + 1);
        userRepo.save(user);
        return allow(user.getDailyColorUses(), l.colorHarmony());
    }

    public Map<String, Object> checkRateOutfit(UserJpa user) {
        user = resetIfNewDay(user);
        PlanLimits l = getLimits(user.getPlan());
        if (user.getDailyRateUses() >= l.rateOutfit())
            return deny("Daily outfit rating limit of " + l.rateOutfit() + " reached.");
        user.setDailyRateUses(user.getDailyRateUses() + 1);
        userRepo.save(user);
        return allow(user.getDailyRateUses(), l.rateOutfit());
    }

    public Map<String, Object> checkShopCard(UserJpa user) {
        user = resetIfNewDay(user);
        PlanLimits l = getLimits(user.getPlan());
        if (user.getDailyShopCardUses() >= l.shopCard())
            return deny("Daily Shop the Look limit of " + l.shopCard() + " reached. Upgrade for more.");
        user.setDailyShopCardUses(user.getDailyShopCardUses() + 1);
        userRepo.save(user);
        return allow(user.getDailyShopCardUses(), l.shopCard());
    }

    public Map<String, Object> checkShopImage(UserJpa user) {
        user = resetIfNewDay(user);
        PlanLimits l = getLimits(user.getPlan());
        if (!l.shopImageEnabled())
            return deny("Shop the Look image generation requires Style+ or Pro.");
        if ("PAYG".equals(user.getPlan())) return checkAndSpendCredits(user, "SHOP_IMAGE");
        if (user.getDailyShopImageUses() >= l.shopImage())
            return deny("Daily shop image limit of " + l.shopImage() + " reached.");
        user.setDailyShopImageUses(user.getDailyShopImageUses() + 1);
        userRepo.save(user);
        return allow(user.getDailyShopImageUses(), l.shopImage());
    }

    public Map<String, Object> checkAiStylist(UserJpa user) {
        user = resetIfNewDay(user);
        PlanLimits l = getLimits(user.getPlan());
        if (l.aiStylist() == 0)
            return deny("AI Stylist requires Style+ or Pro, or buy credits.");
        if ("PAYG".equals(user.getPlan())) return checkAndSpendCredits(user, "AI_STYLIST");
        if (user.getDailyStylistUses() >= l.aiStylist())
            return deny("Daily AI Stylist limit of " + l.aiStylist() + " reached. Buy credits for more.");
        user.setDailyStylistUses(user.getDailyStylistUses() + 1);
        userRepo.save(user);
        return allow(user.getDailyStylistUses(), l.aiStylist());
    }

    public Map<String, Object> checkTryOn(UserJpa user) {
        user = resetIfNewDay(user);
        PlanLimits l = getLimits(user.getPlan());
        if (!l.tryOnEnabled())
            return deny("Virtual Try-On requires Style+ or Pro, or buy credits.");
        if ("PAYG".equals(user.getPlan())) return checkAndSpendCredits(user, "TRY_ON");
        if (user.getDailyTryonUses() >= l.tryOn())
            return deny("Daily Try-On limit of " + l.tryOn() + " reached. Buy credits for more.");
        user.setDailyTryonUses(user.getDailyTryonUses() + 1);
        userRepo.save(user);
        return allow(user.getDailyTryonUses(), l.tryOn());
    }

    public Map<String, Object> checkGenerateModel(UserJpa user) {
        user = resetIfNewDay(user);
        PlanLimits l = getLimits(user.getPlan());
        if (!l.generateModelEnabled())
            return deny("Generate Model is Pro only.");
        if (user.getDailyModelUses() >= l.generateModel())
            return deny("Daily Generate Model limit of " + l.generateModel() + " reached.");
        user.setDailyModelUses(user.getDailyModelUses() + 1);
        userRepo.save(user);
        return allow(user.getDailyModelUses(), l.generateModel());
    }

    public Map<String, Object> checkPublish(UserJpa user) {
        user = resetIfNewMonth(user);
        PlanLimits l = getLimits(user.getPlan());
        if (l.monthlyPublishes() == 0)
            return deny("Community publishing requires Style+ or Pro.");
        if (user.getMonthlyPublishes() >= l.monthlyPublishes())
            return deny("Monthly publish limit of " + l.monthlyPublishes() + " reached.");
        user.setMonthlyPublishes(user.getMonthlyPublishes() + 1);
        userRepo.save(user);
        return Map.of("allowed", true, "remaining", l.monthlyPublishes() - user.getMonthlyPublishes());
    }

    private Map<String, Object> checkAndSpendCredits(UserJpa user, String action) {
        int cost = CREDIT_COSTS.getOrDefault(action, 1);
        if (user.getCredits() < cost)
            return Map.of("allowed", false,
                "reason", "Not enough credits. Need " + cost + ", have " + user.getCredits() + ".",
                "creditsRequired", cost, "creditsAvailable", user.getCredits());
        user.setCredits(user.getCredits() - cost);
        userRepo.save(user);
        return Map.of("allowed", true, "creditsSpent", cost, "creditsRemaining", user.getCredits());
    }

    // ─── Admin ───────────────────────────────────────────────────────────────
    public UserJpa assignPlan(Long userId, String plan, Integer durationDays) {
        UserJpa user = userRepo.findById(userId)
            .orElseThrow(() -> new RuntimeException("User not found"));
        user.setPlan(plan);
        user.setPlanExpiresAt(durationDays != null
            ? System.currentTimeMillis() + (durationDays * 86400000L) : null);
        return userRepo.save(user);
    }

    public UserJpa addCredits(Long userId, int amount) {
        UserJpa user = userRepo.findById(userId)
            .orElseThrow(() -> new RuntimeException("User not found"));
        user.setCredits(user.getCredits() + amount);
        return userRepo.save(user);
    }

    // ─── Plan info for frontend ───────────────────────────────────────────────
    public Map<String, Object> getPlanInfo(UserJpa user) {
        user = resetIfNewDay(user);
        user = resetIfNewMonth(user);
        String plan = user.getPlan();
        PlanLimits l = getLimits(plan);
        Map<String, Object> info = new HashMap<>();
        info.put("plan", plan);
        info.put("planExpiresAt", user.getPlanExpiresAt());
        info.put("credits", user.getCredits());
        info.put("styleDnaCompleted", user.isStyleDnaCompleted());
        info.put("styleDna", user.getStyleDna());
        info.put("colorHarmony",  usage(user.getDailyColorUses(),    l.colorHarmony(), true));
        info.put("rateOutfit",    usage(user.getDailyRateUses(),     l.rateOutfit(), true));
        info.put("shopCard",      usage(user.getDailyShopCardUses(), l.shopCard(), true));
        info.put("shopImage",     usage(user.getDailyShopImageUses(),l.shopImage(), l.shopImageEnabled()));
        info.put("aiStylist",     usage(user.getDailyStylistUses(),  l.aiStylist(), l.aiStylist() > 0));
        info.put("tryOn",         usage(user.getDailyTryonUses(),    l.tryOn(), l.tryOnEnabled()));
        info.put("generateModel", usage(user.getDailyModelUses(),    l.generateModel(), l.generateModelEnabled()));
        info.put("savedLooksLimit", l.savedLooks());
        info.put("monthlyPublishes", Map.of(
            "used", user.getMonthlyPublishes(), "limit", l.monthlyPublishes(),
            "enabled", l.monthlyPublishes() > 0));
        info.put("canEnterContest", l.canEnterContest());
        return info;
    }

    private Map<String, Object> usage(int used, int limit, boolean enabled) {
        boolean unlimited = limit == -1;
        return Map.of("used", used, "limit", unlimited ? -1 : limit,
            "unlimited", unlimited, "enabled", enabled,
            "remaining", unlimited ? 9999 : Math.max(0, limit - used));
    }

    // ─── Style DNA + Wishlist ─────────────────────────────────────────────────
    public UserJpa saveStyleDna(UserJpa user, String styleDna) {
        user.setStyleDna(styleDna);
        user.setStyleDnaCompleted(true);
        return userRepo.save(user);
    }

    public Map<String, Object> toggleWishlist(UserJpa user, Long itemId) {
        String current = user.getWishlistItemIds() != null ? user.getWishlistItemIds() : "";
        List<String> ids = new ArrayList<>(Arrays.asList(current.split(",")));
        ids.removeIf(String::isBlank);
        String sid = String.valueOf(itemId);
        boolean added;
        if (ids.contains(sid)) { ids.remove(sid); added = false; }
        else { ids.add(sid); added = true; }
        user.setWishlistItemIds(String.join(",", ids));
        userRepo.save(user);
        return Map.of("wishlisted", added, "wishlistCount", ids.size());
    }

    public List<Long> getWishlist(UserJpa user) {
        if (user.getWishlistItemIds() == null || user.getWishlistItemIds().isBlank())
            return List.of();
        return Arrays.stream(user.getWishlistItemIds().split(","))
            .filter(s -> !s.isBlank()).map(Long::parseLong).toList();
    }

    public String currentContestMonth() {
        return LocalDate.now(ZoneOffset.UTC).format(DateTimeFormatter.ofPattern("yyyy-MM"));
    }
}
