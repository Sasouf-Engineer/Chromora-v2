package com.aistylist.aistylist.controllers;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.aistylist.aistylist.dto.ResetPasswordRequest;
import com.aistylist.aistylist.dto.SignUpRequest;
import com.aistylist.aistylist.jpa.models.UserJpa;
import com.aistylist.aistylist.services.AuthService;
import com.aistylist.aistylist.services.special.CustomHttpServletRequestService;

import jakarta.servlet.http.HttpServletRequest;
import lombok.AllArgsConstructor;

import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
@AllArgsConstructor
public class AuthController {
    private final AuthService authService;
    private final CustomHttpServletRequestService customHttpServletRequestService;

    /**
     * Health check endpoint for monitoring and keep-alive pings
     * This endpoint is public and does not require authentication
     */
    @GetMapping("/health")
    public Map<String, String> health() {
        try{
        Map<String, String> response = new HashMap<>();
        response.put("status", "healthy");
        response.put("message", "Spring Boot service is running");
        response.put("service", "aistylist-backend");
        return response;
        }catch(Exception e){
            return Map.of("status", "unhealthy", "message", "Service is down: " + e.getMessage());
        }
    }



    @PostMapping("/signup")
    public ResponseEntity<?> signUp(@RequestBody SignUpRequest request ){
        try{
            String email = request.getEmail();
            String password = request.getPassword();
            String username = request.getUsername();
            UserJpa user = authService.registerUser(email, password, username);
            return ResponseEntity.ok(user);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }
    
    @PostMapping("/signin")
    public ResponseEntity<?> signIn(@RequestBody SignUpRequest request) {
        // Enhanced logging for debugging
        System.out.println("=== SIGNIN REQUEST RECEIVED ===");
        System.out.println("Request object: " + request);
        
        String email = request.getEmail();
        String password = request.getPassword();
        
        System.out.println("Email: " + email);
        System.out.println("Password length: " + (password != null ? password.length() : "null"));
        System.out.println("Email is null: " + (email == null));
        System.out.println("Password is null: " + (password == null));
        
        try {
            // Return tokens in response body for localStorage (experiment)
            Map<String, String> tokens = authService.signInWithTokens(email, password);
            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("message", "Login successful");
            response.put("accessToken", tokens.get("accessToken"));
            response.put("refreshToken", tokens.get("refreshToken"));
            System.out.println("=== LOGIN SUCCESSFUL ===");
            return ResponseEntity.ok().body(response);
        } catch (Exception e) {
            // Better error logging
            System.err.println("=== LOGIN FAILED ===");
            System.err.println("Login failed for email: " + email);
            System.err.println("Error type: " + e.getClass().getName());
            System.err.println("Error message: " + e.getMessage());
            e.printStackTrace();
            
            Map<String, Object> errorResponse = new HashMap<>();
            errorResponse.put("success", false);
            errorResponse.put("error", e.getMessage());
            errorResponse.put("errorType", e.getClass().getSimpleName());
            return ResponseEntity.status(401).body(errorResponse);
        }
    }


    @GetMapping("/refresh")
    public ResponseEntity<?> refreshAccessToken(HttpServletRequest request){
        try{
            String refreshToken = customHttpServletRequestService.extractRefreshTokenFromRequest(request);
            if(refreshToken == null){
                return ResponseEntity.status(401).body("Refresh token is missing");
            }
            String newAccessToken = authService.refreshAccessTokenString(refreshToken);
            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("accessToken", newAccessToken);
            return ResponseEntity.ok().body(response);
        } catch (Exception e) {
            return ResponseEntity.status(401).body(e.getMessage());
        }
    }
    @GetMapping("/me")
    public ResponseEntity<?> getCurrentlyLoggedInUser(HttpServletRequest request){
        try{
            UserJpa user = customHttpServletRequestService.getCurrentlyLoggedInUser(request);
            if(user == null){
                return ResponseEntity.status(401).body("No user is currently logged in");
            }
            return ResponseEntity.ok(user);
        } catch (Exception e) {
            return ResponseEntity.status(401).body(e.getMessage());
        }
    }

    @GetMapping("/validate")
    public ResponseEntity<?> validateUser(@RequestParam String code, @RequestParam String email){
        try{
            if(authService.validateUser(email, code)){ // Fixed parameter order
                return ResponseEntity.ok("User validated successfully");
            }
            else
                return ResponseEntity.badRequest().body("Invalid code or email");
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @GetMapping("/send-reset-password-code")
    public ResponseEntity<?> sendResetPasswordCode(@RequestParam String email){
        try{
            authService.sendPasswordResetCode(email);
            return ResponseEntity.ok("Reset password code sent successfully");
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }






    @PostMapping("/reset-password")
    public ResponseEntity<?> resetPassword(@RequestBody ResetPasswordRequest request){
        String email = request.getEmail();
        String code = request.getCode();
        String newPassword = request.getNewPassword();
        try{
            if(authService.resetPassword(email, code, newPassword)){
                return ResponseEntity.ok("Password reset successfully");
            }
            else{
                return ResponseEntity.badRequest().body("Invalid code or email");
            }
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }
    


        @GetMapping("/verify-token")
        public ResponseEntity<?> verifyToken(HttpServletRequest request){
            try{
                String accessToken = customHttpServletRequestService.extractAccessTokenFromRequest(request);
                if(accessToken == null){
                    return ResponseEntity.status(401).body("Access token is missing");
                }
                if(authService.verifyLogin(accessToken)){
                    return ResponseEntity.ok("Token is valid");
                }else{
                    return ResponseEntity.status(401).body("Token is invalid");
                }
            } catch (Exception e) {
                return ResponseEntity.status(401).body(e.getMessage());
            }
        }

        @PostMapping("/logout")
        public ResponseEntity<?> logout(){
            try{
                // LocalStorage-based logout (frontend clears tokens)
                Map<String, Object> response = new HashMap<>();
                response.put("success", true);
                response.put("message", "Logged out successfully");
                return ResponseEntity.ok(response);
            } catch (Exception e) {
                return ResponseEntity.status(500).body("Logout failed: " + e.getMessage());
            }
        }

        @PostMapping("/verify-reset-code")
        public ResponseEntity<?> verifyResetCode(@RequestBody ResetPasswordRequest request){
            String email = request.getEmail();
            String code = request.getCode();
            try{
                if(authService.verifyResetCodeForEmail(email, code)){
                    return ResponseEntity.ok("Reset code is valid");
                }else{
                    return ResponseEntity.badRequest().body("Invalid reset code or email");
                }
            } catch (Exception e) {
                return ResponseEntity.badRequest().body(e.getMessage());
            }

}
}