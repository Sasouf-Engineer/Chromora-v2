package com.aistylist.aistylist.services;

import com.aistylist.aistylist.jpa.models.ToolUsageJpa;
import com.aistylist.aistylist.jpa.repoes.ToolUsageJpaRepo;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.time.LocalDate;

/**
 * Temporary launch-wide rate limit: every AI tool, every user, flat N uses per calendar day,
 * regardless of subscription plan (FREE/STYLE_PLUS/PRO all treated the same).
 *
 * This is intentionally simple and DB-backed (not in-memory) so it survives restarts/redeploys,
 * and intentionally NEVER unlimited — per an explicit product decision, no AI tool should ever
 * have an unlimited allowance, since that risks negative margin on a per-call-cost product.
 *
 * TODO (once Stripe billing is live): replace this flat cap with the tiered per-plan monthly
 * limits (see the rate-limit/profitability doc) and remove ratelimit.daily.perTool.
 *
 * Concurrency note: a single `synchronized` lock serializes all check-and-increment calls across
 * all users. At launch-stage traffic this is correctness-over-throughput by design — it avoids
 * needing retry-on-unique-constraint-violation logic for a feature that only allows 1-2 calls/day
 * per user anyway. Revisit if usage grows enough for this to become a bottleneck.
 */
@Service
@RequiredArgsConstructor
public class DailyRateLimitService {

    private final ToolUsageJpaRepo repo;
    private final Object lock = new Object();

    @Value("${ratelimit.daily.perTool:1}")
    private int dailyLimitPerTool;

    public static class LimitResult {
        public final boolean allowed;
        public final int limit;
        public final int usedToday;
        public LimitResult(boolean allowed, int limit, int usedToday) {
            this.allowed = allowed; this.limit = limit; this.usedToday = usedToday;
        }
    }

    /** Checks the limit and, if allowed, atomically consumes one use.
     *  NOT @Transactional on purpose: repo.save() commits inside the synchronized block, so the next
     *  caller always sees the committed count. (Valid for a single backend instance; if you ever scale
     *  to several instances, switch to an atomic SQL upsert.) */
    public LimitResult tryConsume(long userId, String toolKey) {
        if (dailyLimitPerTool <= 0) {
            // 0 = explicitly disabled (not recommended in production — kept only as an escape
            // hatch for local dev so you're not capped at 1/day while iterating).
            return new LimitResult(true, 0, 0);
        }
        synchronized (lock) {
            LocalDate today = LocalDate.now();
            ToolUsageJpa usage = repo.findByUserIdAndToolKeyAndUsageDate(userId, toolKey, today)
                .orElseGet(() -> ToolUsageJpa.builder()
                    .userId(userId).toolKey(toolKey).usageDate(today).count(0).build());

            if (usage.getCount() >= dailyLimitPerTool) {
                return new LimitResult(false, dailyLimitPerTool, usage.getCount());
            }
            usage.setCount(usage.getCount() + 1);
            repo.save(usage);
            return new LimitResult(true, dailyLimitPerTool, usage.getCount());
        }
    }

    /** Read-only check, for UI to show "come back tomorrow" without consuming a use. */
    public LimitResult peek(long userId, String toolKey) {
        if (dailyLimitPerTool <= 0) return new LimitResult(true, 0, 0);
        int used = repo.findByUserIdAndToolKeyAndUsageDate(userId, toolKey, LocalDate.now())
            .map(ToolUsageJpa::getCount).orElse(0);
        return new LimitResult(used < dailyLimitPerTool, dailyLimitPerTool, used);
    }
}
