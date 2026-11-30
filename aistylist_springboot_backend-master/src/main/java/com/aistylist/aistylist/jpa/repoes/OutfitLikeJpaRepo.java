package com.aistylist.aistylist.jpa.repoes;

import com.aistylist.aistylist.jpa.models.OutfitLikeJpa;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface OutfitLikeJpaRepo extends JpaRepository<OutfitLikeJpa, Long> {
    Optional<OutfitLikeJpa> findByUserIdAndOutfitId(Long userId, Long outfitId);
    boolean existsByUserIdAndOutfitId(Long userId, Long outfitId);
    long countByOutfitId(Long outfitId);
}
