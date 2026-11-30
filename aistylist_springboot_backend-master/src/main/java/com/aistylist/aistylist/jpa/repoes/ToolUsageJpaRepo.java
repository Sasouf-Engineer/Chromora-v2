package com.aistylist.aistylist.jpa.repoes;

import com.aistylist.aistylist.jpa.models.ToolUsageJpa;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.Optional;

public interface ToolUsageJpaRepo extends JpaRepository<ToolUsageJpa, Long> {
    Optional<ToolUsageJpa> findByUserIdAndToolKeyAndUsageDate(Long userId, String toolKey, LocalDate usageDate);
}
