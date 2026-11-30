package com.aistylist.aistylist.config;

import jakarta.servlet.*;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

@Component
public class RateLimitFilter implements Filter {

    // Simple sliding-window rate limiter — no external dependencies
    private final ConcurrentHashMap<String, long[]> requestLog = new ConcurrentHashMap<>();

    // Expensive AI endpoints: max 20 req/min per IP
    private static final int AI_LIMIT = 20;
    // General endpoints: max 120 req/min per IP
    private static final int GENERAL_LIMIT = 120;
    private static final long WINDOW_MS = 60_000L;

    private static final String[] EXPENSIVE_PREFIXES = {
        "/api/ai/", "/api/catalog/looks"
    };

    @Override
    public void doFilter(ServletRequest req, ServletResponse res, FilterChain chain)
            throws IOException, ServletException {

        HttpServletRequest request = (HttpServletRequest) req;
        HttpServletResponse response = (HttpServletResponse) res;

        String path = request.getRequestURI();
        // Skip rate limiting for auth and static
        if (path.startsWith("/api/auth/") || path.startsWith("/actuator")) {
            chain.doFilter(req, res);
            return;
        }

        String ip = getClientIp(request);
        boolean expensive = isExpensive(path);
        String key = (expensive ? "ai:" : "g:") + ip;
        int limit = expensive ? AI_LIMIT : GENERAL_LIMIT;

        if (isRateLimited(key, limit)) {
            response.setStatus(429);
            response.setContentType("application/json");
            response.setHeader("Retry-After", "60");
            response.getWriter().write(
                "{\"error\":\"Too many requests. Please slow down.\",\"retryAfterSeconds\":60}"
            );
            return;
        }

        chain.doFilter(req, res);
    }

    private boolean isRateLimited(String key, int limit) {
        long now = System.currentTimeMillis();
        long windowStart = now - WINDOW_MS;

        requestLog.compute(key, (k, timestamps) -> {
            if (timestamps == null) return new long[]{now, 1};
            // timestamps[0] = window start, timestamps[1] = count
            if (timestamps[0] < windowStart) {
                // New window
                timestamps[0] = now;
                timestamps[1] = 1;
            } else {
                timestamps[1]++;
            }
            return timestamps;
        });

        long[] entry = requestLog.get(key);
        return entry != null && entry[1] > limit;
    }

    private boolean isExpensive(String path) {
        for (String prefix : EXPENSIVE_PREFIXES) {
            if (path.startsWith(prefix)) return true;
        }
        return false;
    }

    private String getClientIp(HttpServletRequest request) {
        String xff = request.getHeader("X-Forwarded-For");
        if (xff != null && !xff.isBlank()) return xff.split(",")[0].trim();
        String realIp = request.getHeader("X-Real-IP");
        return (realIp != null && !realIp.isBlank()) ? realIp : request.getRemoteAddr();
    }

    @Override public void init(FilterConfig fc) {}
    @Override public void destroy() {}
}
