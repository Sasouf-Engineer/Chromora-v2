package com.aistylist.aistylist.config;

import java.io.IOException;

import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import com.aistylist.aistylist.dto.TokenPair;
import com.aistylist.aistylist.services.JwtService;
import com.aistylist.aistylist.services.special.CustomHttpServletRequestService;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
public class JwtFilter extends OncePerRequestFilter {
    private final JwtService jwtService;
    private final UserDetailsService userDetailsService;
    private final CustomHttpServletRequestService customHttpServletRequestService;

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {

        String requestPath = request.getRequestURI();
        String method = request.getMethod();

        // Skip OPTIONS (CORS preflight) - must pass through without auth
        if ("OPTIONS".equalsIgnoreCase(method)) {
            response.setHeader("Access-Control-Allow-Origin", "*");
            response.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS, PATCH");
            response.setHeader("Access-Control-Allow-Headers", "*");
            response.setStatus(200);
            filterChain.doFilter(request, response);
            return;
        }

        // Skip JWT validation for public endpoints
        if (requestPath.startsWith("/api/auth/") || requestPath.startsWith("/virtual/test/")) {
            filterChain.doFilter(request, response);
            return;
        }

        String accessToken = null;

        // 1. Try Bearer header first (Angular sends this)
        String authHeader = request.getHeader("Authorization");
        if (authHeader != null && authHeader.startsWith("Bearer ")) {
            accessToken = authHeader.substring(7);
        }

        // 2. Fall back to cookie (old flow)
        if (accessToken == null || accessToken.isBlank()) {
            TokenPair tokenPair = customHttpServletRequestService.extractTokenPairFromRequestCookie(request);
            if (tokenPair != null && tokenPair.getAccessToken() != null
                    && !tokenPair.getAccessToken().isBlank()) {
                accessToken = tokenPair.getAccessToken();
            }
        }

        // 3. Authenticate if token found
        if (accessToken != null && !accessToken.isBlank()) {
            try {
                String email = jwtService.extractUsernameFromToken(accessToken);

                if (email != null && SecurityContextHolder.getContext().getAuthentication() == null) {
                    UserDetails userDetails = userDetailsService.loadUserByUsername(email);

                    if (userDetails != null && jwtService.isValidToken(accessToken, userDetails)) {
                        UsernamePasswordAuthenticationToken authToken =
                            new UsernamePasswordAuthenticationToken(
                                userDetails, null, userDetails.getAuthorities());
                        authToken.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
                        SecurityContextHolder.getContext().setAuthentication(authToken);
                    }
                }
            } catch (Exception e) {
                System.err.println("JWT Authentication error: " + e.getMessage());
            }
        }

        filterChain.doFilter(request, response);
    }
}
