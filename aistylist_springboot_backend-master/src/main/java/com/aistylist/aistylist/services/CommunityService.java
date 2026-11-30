package com.aistylist.aistylist.services;

import com.aistylist.aistylist.jpa.models.*;
import com.aistylist.aistylist.jpa.repoes.*;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class CommunityService {

    private final CommunityOutfitJpaRepo outfitRepo;
    private final OutfitLikeJpaRepo likeRepo;
    private final OutfitRatingJpaRepo ratingRepo;
    private final CatalogItemJpaRepo itemRepo;
    private final UserJpaRepo userRepo;
    private final SubscriptionService subscriptionService;

    // ─── Ratings ──────────────────────────────────────────────────────────────

    public OutfitRatingJpa submitRating(UserJpa user, int stars, String occasion,
                                         String styleKeywords, String mode) {
        if (stars < 1 || stars > 5) throw new RuntimeException("Stars must be 1-5");
        OutfitRatingJpa rating = OutfitRatingJpa.builder()
            .user(user).stars(stars).occasion(occasion)
            .styleKeywords(styleKeywords).mode(mode).build();
        return ratingRepo.save(rating);
    }

    public Map<String, Object> getTrendReport() {
        List<Object[]> byOccasion = ratingRepo.getOccasionAverages();
        List<Object[]> topKeywords = ratingRepo.getTopStyleKeywords();
        long totalRatings = ratingRepo.count();
        long last30Days = ratingRepo.countByCreatedAtAfter(
            System.currentTimeMillis() - 30L * 86400000);

        Map<String, Object> report = new HashMap<>();
        report.put("totalRatings", totalRatings);
        report.put("last30Days", last30Days);
        report.put("byOccasion", byOccasion.stream().map(r -> Map.of(
            "occasion", r[0], "avgStars", r[1], "count", r[2]
        )).collect(Collectors.toList()));
        report.put("topKeywords", topKeywords.stream().limit(10).map(r -> Map.of(
            "keywords", r[0], "avgStars", r[1]
        )).collect(Collectors.toList()));
        return report;
    }

    // ─── Community feed ───────────────────────────────────────────────────────

    public Map<String, Object> publishOutfit(UserJpa user, String outfitName, String occasion,
                                              String mode, String imageB64, String report,
                                              List<Long> itemIds) {
        String month = subscriptionService.currentContestMonth();

        // Check if user already published this month
        List<CommunityOutfitJpa> existing = outfitRepo.findByUserIdAndContestMonth(user.getId(), month);
        if (existing.size() >= 3) throw new RuntimeException("You can publish up to 3 outfits per month");

        String itemIdsStr = itemIds != null
            ? itemIds.stream().map(String::valueOf).collect(Collectors.joining(",")) : "";

        CommunityOutfitJpa outfit = CommunityOutfitJpa.builder()
            .user(user).outfitName(outfitName).occasion(occasion)
            .mode(mode).imageB64(imageB64).report(report)
            .itemIds(itemIdsStr).contestMonth(month).active(true).build();

        return outfitToMap(outfitRepo.save(outfit), user.getId());
    }

    public List<Map<String, Object>> getFeed(String sort, String occasion,
                                              int page, int size, Long currentUserId) {
        String month = subscriptionService.currentContestMonth();
        PageRequest pageable = PageRequest.of(page, size);
        List<CommunityOutfitJpa> outfits;

        if (occasion != null && !occasion.isBlank() && !"all".equalsIgnoreCase(occasion)) {
            outfits = "likes".equals(sort)
                ? outfitRepo.findByActiveTrueAndContestMonthAndOccasionOrderByLikesDesc(month, occasion, pageable)
                : outfitRepo.findByActiveTrueAndContestMonthAndOccasionOrderByCreatedAtDesc(month, occasion, pageable);
        } else {
            outfits = "likes".equals(sort)
                ? outfitRepo.findByActiveTrueAndContestMonthOrderByLikesDesc(month, pageable)
                : outfitRepo.findByActiveTrueAndContestMonthOrderByCreatedAtDesc(month, pageable);
        }
        return outfits.stream().map(o -> outfitToMap(o, currentUserId)).collect(Collectors.toList());
    }

    public Map<String, Object> toggleLike(UserJpa user, Long outfitId) {
        CommunityOutfitJpa outfit = outfitRepo.findById(outfitId)
            .orElseThrow(() -> new RuntimeException("Outfit not found"));

        Optional<OutfitLikeJpa> existing = likeRepo.findByUserIdAndOutfitId(user.getId(), outfitId);
        boolean liked;
        if (existing.isPresent()) {
            likeRepo.delete(existing.get());
            outfit.setLikes(Math.max(0, outfit.getLikes() - 1));
            liked = false;
        } else {
            OutfitLikeJpa like = OutfitLikeJpa.builder().user(user).outfit(outfit).build();
            likeRepo.save(like);
            outfit.setLikes(outfit.getLikes() + 1);
            liked = true;
        }
        outfitRepo.save(outfit);
        return Map.of("liked", liked, "likes", outfit.getLikes());
    }

    public void deleteOutfit(Long outfitId, Long userId, boolean isAdmin) {
        CommunityOutfitJpa outfit = outfitRepo.findById(outfitId)
            .orElseThrow(() -> new RuntimeException("Outfit not found"));
        if (!isAdmin && outfit.getUser().getId() != userId)
            throw new RuntimeException("Not authorized");
        outfit.setActive(false);
        outfitRepo.save(outfit);
    }

    public List<Map<String, Object>> getLeaderboard() {
        String month = subscriptionService.currentContestMonth();
        return outfitRepo.findByActiveTrueAndContestMonthOrderByLikesDesc(
            month, PageRequest.of(0, 10))
            .stream().map(o -> outfitToMap(o, null)).collect(Collectors.toList());
    }

    // ─── Helpers ──────────────────────────────────────────────────────────────

    private Map<String, Object> outfitToMap(CommunityOutfitJpa o, Long currentUserId) {
        Map<String, Object> m = new HashMap<>();
        m.put("id", o.getId());
        m.put("outfitName", o.getOutfitName());
        m.put("occasion", o.getOccasion());
        m.put("mode", o.getMode());
        m.put("imageB64", o.getImageB64());
        m.put("report", o.getReport());
        m.put("likes", o.getLikes());
        m.put("createdAt", o.getCreatedAt());
        m.put("contestMonth", o.getContestMonth());
        m.put("username", o.getUser().getUsername());
        m.put("userId", o.getUser().getId());
        m.put("isOwner", currentUserId != null && o.getUser().getId() == currentUserId);
        m.put("likedByMe", currentUserId != null &&
            likeRepo.existsByUserIdAndOutfitId(currentUserId, o.getId()));

        // Resolve catalog items
        if (o.getItemIds() != null && !o.getItemIds().isBlank()) {
            List<Long> ids = Arrays.stream(o.getItemIds().split(","))
                .map(Long::parseLong).collect(Collectors.toList());
            List<Map<String, Object>> items = itemRepo.findAllById(ids).stream()
                .map(item -> {
                    Map<String, Object> im = new HashMap<>();
                    im.put("id", item.getId());
                    im.put("name", item.getName());
                    im.put("category", item.getCategory().name());
                    im.put("price", item.getPrice());
                    im.put("buyUrl", item.getBuyUrl());
                    im.put("brandName", item.getBrand().getName());
                    return im;
                }).collect(Collectors.toList());
            m.put("items", items);
        } else {
            m.put("items", List.of());
        }
        return m;
    }
}
