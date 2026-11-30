package com.aistylist.aistylist.jpa.repoes;

import com.aistylist.aistylist.jpa.models.WardrobeItemJpa;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface WardrobeItemJpaRepo extends JpaRepository<WardrobeItemJpa, Long> {
    List<WardrobeItemJpa> findByUserIdOrderByCreatedAtDesc(Long userId);
    List<WardrobeItemJpa> findByIdInAndUserId(List<Long> ids, Long userId);
    long countByUserId(Long userId);
}
