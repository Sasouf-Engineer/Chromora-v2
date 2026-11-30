package com.aistylist.aistylist.jpa.models;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;

// Tracks how many times a given user has used a given AI tool on a given day.
// Backs the temporary launch-wide "1 use per tool per day" cap (DailyRateLimitService).
// DB-backed (not in-memory) so the limit survives app restarts/redeploys.
@Entity
@Table(
    name = "tool_usage",
    uniqueConstraints = @UniqueConstraint(columnNames = {"user_id", "tool_key", "usage_date"})
)
@NoArgsConstructor @AllArgsConstructor @Builder @Data
public class ToolUsageJpa {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    // e.g. "rate-outfit", "color-coherence", "ai-stylist", "shop-the-look",
    // "virtual-try-on", "generate-model", "mimick-pose", "wardrobe-extract", "wardrobe-compose"
    @Column(name = "tool_key", nullable = false, length = 64)
    private String toolKey;

    @Column(name = "usage_date", nullable = false)
    private LocalDate usageDate;

    @Column(name = "use_count", nullable = false)
    @Builder.Default
    private int count = 0;
}
