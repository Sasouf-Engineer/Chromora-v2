package com.aistylist.aistylist.jpa.repoes;

import com.aistylist.aistylist.jpa.models.CommunityOutfitJpa;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.domain.Pageable;
import java.util.List;

public interface CommunityOutfitJpaRepo extends JpaRepository<CommunityOutfitJpa, Long> {
    List<CommunityOutfitJpa> findByActiveTrueAndContestMonthOrderByCreatedAtDesc(String contestMonth, Pageable pageable);
    List<CommunityOutfitJpa> findByActiveTrueAndContestMonthOrderByLikesDesc(String contestMonth, Pageable pageable);
    List<CommunityOutfitJpa> findByActiveTrueAndContestMonthAndOccasionOrderByLikesDesc(String contestMonth, String occasion, Pageable pageable);
    List<CommunityOutfitJpa> findByActiveTrueAndContestMonthAndOccasionOrderByCreatedAtDesc(String contestMonth, String occasion, Pageable pageable);
    List<CommunityOutfitJpa> findByUserIdAndContestMonth(Long userId, String contestMonth);
    long countByActiveTrueAndContestMonth(String contestMonth);
}
