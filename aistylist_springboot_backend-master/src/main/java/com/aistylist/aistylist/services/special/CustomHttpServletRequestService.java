package com.aistylist.aistylist.services.special;

import org.springframework.stereotype.Service;

import com.aistylist.aistylist.dto.TokenPair;
import com.aistylist.aistylist.jpa.models.UserJpa;
import com.aistylist.aistylist.jpa.repoes.UserJpaRepo;
import com.aistylist.aistylist.services.JwtService;

import jakarta.servlet.http.HttpServletRequest;
import lombok.AllArgsConstructor;

@Service
@AllArgsConstructor
public class CustomHttpServletRequestService {
    private final UserJpaRepo userJpaRepo;
    private final JwtService jwtService;


    public TokenPair extractTokenPairFromRequestCookie(HttpServletRequest request){
        // First try Authorization header (localStorage experiment)
        String authHeader = request.getHeader("Authorization");
        if (authHeader != null && authHeader.startsWith("Bearer ")) {
            String accessToken = authHeader.substring(7);
            TokenPair tokenPair = new TokenPair();
            tokenPair.setAccessToken(accessToken);
            // Refresh token from custom header
            String refreshToken = request.getHeader("X-Refresh-Token");
            if (refreshToken != null && !refreshToken.trim().isEmpty()) {
                tokenPair.setRefreshToken(refreshToken);
            }
            return tokenPair;
        }
        
        // Fallback to cookies
        var cookies = request.getCookies();
        if(cookies == null) {
            return null;
        }
        TokenPair tokenPair = new TokenPair();
        String accessToken = null;
        String refreshToken = null;
        
        for (var cookie : cookies) {
            if (cookie.getName().equals("refreshToken")) {
                refreshToken = cookie.getValue();
            } else if (cookie.getName().equals("accessToken")) {
                accessToken = cookie.getValue();
            }
        }
        
        // Only return TokenPair if we have at least an access token
        if (accessToken != null && !accessToken.trim().isEmpty()) {
            tokenPair.setAccessToken(accessToken);
            tokenPair.setRefreshToken(refreshToken);
            return tokenPair;
        }
        
        return null;
    }
    public String extractAccessTokenFromRequest(HttpServletRequest request){
        TokenPair tokenPair = extractTokenPairFromRequestCookie(request);
        if (tokenPair == null) {
            return null;
        }
        return tokenPair.getAccessToken();
    }
    public String extractRefreshTokenFromRequest(HttpServletRequest request){
        TokenPair tokenPair = extractTokenPairFromRequestCookie(request);
        if (tokenPair == null) {
            return null;
        }
        return tokenPair.getRefreshToken();
    }

    public UserJpa getCurrentlyLoggedInUser(HttpServletRequest request){
        TokenPair tokenPair = extractTokenPairFromRequestCookie(request);
        if (tokenPair == null || tokenPair.getAccessToken() == null || tokenPair.getAccessToken().trim().isEmpty()) {
            return null;
        }
        try {
            String email = jwtService.extractUsernameFromToken(tokenPair.getAccessToken());
            if (email == null || email.trim().isEmpty()) {
                return null;
            }
            return userJpaRepo.findByEmail(email).orElse(null);
        } catch (Exception e) {
            System.err.println("Error extracting user from token: " + e.getMessage());
            return null;
        }
    }
    

}
