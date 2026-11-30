package com.aistylist.aistylist.services;

import java.util.HashMap;
import java.util.Map;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseCookie;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import com.aistylist.aistylist.dto.CookiesTokenPair;
import com.aistylist.aistylist.jpa.models.ResetPasswordCodeJpa;
import com.aistylist.aistylist.jpa.models.UserJpa;
import com.aistylist.aistylist.jpa.models.ValidationCodeJpa;
import com.aistylist.aistylist.jpa.repoes.ResetPasswordCodeJpaRepo;
import com.aistylist.aistylist.jpa.repoes.UserJpaRepo;
import com.aistylist.aistylist.jpa.repoes.ValidationCodeJpaRepo;

import jakarta.transaction.Transactional;
import lombok.AllArgsConstructor;
import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor

public class AuthService {
    @Value("${fastapi.url}")
    private String fastApiUrl;
    @Value("${frontend.url}")
    private String frontendUrl;

    private final UserJpaRepo userJpaRepo;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;
    private final UserDetailsService userDetailsService;
    private final ValidationCodeJpaRepo validationCodeRepo;
    private final EmailService emailService;
    private final ResetPasswordCodeJpaRepo resetPasswordCodeJpaRepo;







    @Transactional
    public UserJpa registerUser(String email, String password, String username) {
        UserJpa user = new UserJpa();
        user.setEmail(email);
        user.setHashedPassword(passwordEncoder.encode(password));
        user.setUsername(username);
         userJpaRepo.save(user);
         ValidationCodeJpa code = ValidationCodeJpa.builder().email(email).build();
         ValidationCodeJpa savedCode = validationCodeRepo.save(code);
         emailService.sendVerificationEmail(email, username, savedCode.getCode());

        return user;
    }


    public CookiesTokenPair signIn(String email, String password){
        Authentication authentication = authenticationManager.authenticate(
            new UsernamePasswordAuthenticationToken(email, password)
        );
        
        SecurityContextHolder.getContext().setAuthentication(authentication);
        UserJpa user = userJpaRepo.findByEmail(email).orElseThrow(() -> new RuntimeException("User not found"));
        if(!user.isActive()){
            throw new RuntimeException("User is not active. Please validate your email.");
        }
        return jwtService.generateTokenPairCookie(authentication);
        
    }

    // LocalStorage experiment: Return tokens as Map instead of cookies
    public Map<String, String> signInWithTokens(String email, String password){
        Authentication authentication = authenticationManager.authenticate(
            new UsernamePasswordAuthenticationToken(email, password)
        );
        
        SecurityContextHolder.getContext().setAuthentication(authentication);
        UserJpa user = userJpaRepo.findByEmail(email).orElseThrow(() -> new RuntimeException("User not found"));
        if(!user.isActive()){
            throw new RuntimeException("User is not active. Please validate your email.");
        }
        
        String accessToken = jwtService.generateAccessToken(authentication);
        String refreshToken = jwtService.generateRefreshToken(authentication);
        
        Map<String, String> tokens = new HashMap<>();
        tokens.put("accessToken", accessToken);
        tokens.put("refreshToken", refreshToken);
        return tokens;
    }


    public ResponseCookie refreshAccessToken(String refreshToken){
        try{
            if(!jwtService.isRefreshToken(refreshToken)){
                throw new RuntimeException("Token is not a refresh token");
            }

            String email = jwtService.extractUsernameFromToken(refreshToken);
            UserDetails userDetails = userDetailsService.loadUserByUsername(email);

            if (!jwtService.isValidToken(refreshToken, userDetails)) {
                throw new RuntimeException("Invalid refresh token");
            }


            Authentication authentication = new UsernamePasswordAuthenticationToken(userDetails, null, userDetails.getAuthorities());
            return ResponseCookie.from("accessToken", jwtService.generateAccessToken(authentication))
                    .httpOnly(true)
                    .secure(true)
                    .path("/")
                    .maxAge(3600) // 1 hour
                    .sameSite("None")  // MUST be None for cross-site requests
                    .build();

        }
        catch(Exception e){
            throw new RuntimeException("Could not refresh access token: " + e.getMessage());
        }
    }

    // LocalStorage experiment: Return new access token as String
    public String refreshAccessTokenString(String refreshToken){
        try{
            if(!jwtService.isRefreshToken(refreshToken)){
                throw new RuntimeException("Token is not a refresh token");
            }

            String email = jwtService.extractUsernameFromToken(refreshToken);
            UserDetails userDetails = userDetailsService.loadUserByUsername(email);

            if (!jwtService.isValidToken(refreshToken, userDetails)) {
                throw new RuntimeException("Invalid refresh token");
            }

            Authentication authentication = new UsernamePasswordAuthenticationToken(userDetails, null, userDetails.getAuthorities());
            return jwtService.generateAccessToken(authentication);

        }
        catch(Exception e){
            throw new RuntimeException("Could not refresh access token: " + e.getMessage());
        }
    }




    public boolean validateUser(String email, String code){
        ValidationCodeJpa validationCode = validationCodeRepo.findByEmailAndCode(email, code).orElse(null);
        
        // Check if validation code exists
        if(validationCode == null){
            return false;
        }
           
        
        // Find the user
        UserJpa user = userJpaRepo.findByEmail(email).orElse(null);
        if(user == null){
            return false;
        }
        
        // Activate user and clean up validation code
        user.setActive(true);
        userJpaRepo.save(user);
        validationCodeRepo.delete(validationCode);

        // Send welcome email
        try {
            emailService.sendWelcomeEmail(user.getEmail(), user.getUsername());
        } catch (Exception e) {
            // Don't fail activation if welcome email fails
        }
        return true;
    }



    public boolean sendPasswordResetCode(String email){
        UserJpa user = userJpaRepo.findByEmail(email).orElse(null);
        if(user == null){
            throw new RuntimeException("User with email " + email + " does not exist");
        }
        ResetPasswordCodeJpa code = ResetPasswordCodeJpa.builder().email(email).build();
        ResetPasswordCodeJpa savedCode = resetPasswordCodeJpaRepo.save(code);
        emailService.sendPasswordResetEmail(email, user.getUsername(), savedCode.getCode());

        return true;
    }


    public boolean resetPassword(String email, String code, String newPassword){
        ResetPasswordCodeJpa resetPasswordCode = resetPasswordCodeJpaRepo.findByEmailAndCode(email, code).orElse(null);
        // Check if reset password code exists
        if(resetPasswordCode == null){
            throw new RuntimeException("Invalid code or email");
        }
           
        
        // Find the user
        UserJpa user = userJpaRepo.findByEmail(email).orElse(null);
        if(user == null){
            throw new RuntimeException("User with email " + email + " does not exist");

        }
        
        // Update password and clean up validation code
        user.setHashedPassword(passwordEncoder.encode(newPassword));
        userJpaRepo.save(user);
        resetPasswordCodeJpaRepo.delete(resetPasswordCode);
        return true;

    }

    public boolean verifyLogin(String accessToken){
        /*Since the frontend won't rely heavily on the backend,
         * we can just verify the access token by verifying the existence of it's holder 
         * and it's payload on the backend
         */

        String email = jwtService.extractUsernameFromToken(accessToken);
        UserJpa user = userJpaRepo.findByEmail(email).orElse(null);
        return user != null;
    }

    public boolean verifyResetCodeForEmail(String email, String code){
        ResetPasswordCodeJpa resetPasswordCode = resetPasswordCodeJpaRepo.findByEmailAndCode(email, code).orElse(null);
        return resetPasswordCode != null;
    }
}