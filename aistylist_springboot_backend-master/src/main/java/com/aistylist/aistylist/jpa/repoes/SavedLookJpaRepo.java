package com.aistylist.aistylist.jpa.repoes;

import com.aistylist.aistylist.jpa.models.SavedLookJpa;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface SavedLookJpaRepo extends JpaRepository<SavedLookJpa, Long> {
    List<SavedLookJpa> findByUserIdOrderByCreatedAtDesc(Long userId);
}
