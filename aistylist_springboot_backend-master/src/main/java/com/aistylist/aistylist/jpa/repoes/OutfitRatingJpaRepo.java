package com.aistylist.aistylist.jpa.repoes;

import com.aistylist.aistylist.jpa.models.OutfitRatingJpa;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import java.util.List;

public interface OutfitRatingJpaRepo extends JpaRepository<OutfitRatingJpa, Long> {
    List<OutfitRatingJpa> findByUserId(Long userId);

    @Query("SELECT r.occasion, AVG(r.stars), COUNT(r) FROM OutfitRatingJpa r GROUP BY r.occasion ORDER BY AVG(r.stars) DESC")
    List<Object[]> getOccasionAverages();

    @Query("SELECT r.styleKeywords, AVG(r.stars) FROM OutfitRatingJpa r WHERE r.stars >= 4 GROUP BY r.styleKeywords ORDER BY COUNT(r) DESC")
    List<Object[]> getTopStyleKeywords();

    long countByCreatedAtAfter(long timestamp);
}
