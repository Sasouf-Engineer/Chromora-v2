package com.aistylist.aistylist.services;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import com.aistylist.aistylist.jpa.repoes.ResetPasswordCodeJpaRepo;

import lombok.RequiredArgsConstructor;

/**
 * Service to keep both FastAPI and Angular frontend alive on Render by pinging them periodically.
 * Render's free tier spins down services after 15 minutes of inactivity.
 * This service pings both endpoints every 5 minutes to prevent that.
 */
@Service
@RequiredArgsConstructor
public class KeepAliveService {
    
    private static final Logger log = LoggerFactory.getLogger(KeepAliveService.class);
    
    private final ResetPasswordCodeJpaRepo resetPasswordCodeJpaRepo;
    private final RestTemplate restTemplate = new RestTemplate();
    
    @Value("${fastapi.url:}")
    private String fastApiUrl;
    
    @Value("${frontend.url:}")
    private String frontendUrl;
    
    /**
     * Ping FastAPI endpoint every 5 minutes (300,000 milliseconds)
     * This runs automatically in the background
     */
    @Scheduled(fixedRate = 300000) // 5 minutes
    public void pingFastApi() {
        // Only ping if URL is configured
        if (fastApiUrl == null || fastApiUrl.isEmpty()) {
            log.debug("FastAPI URL not configured, skipping keep-alive ping");
            return;
        }
        
        try {
            String healthUrl = fastApiUrl + "/health";
            log.info("Pinging FastAPI to keep it alive: {}", healthUrl);
            
            String response = restTemplate.getForObject(healthUrl, String.class);
            log.info("FastAPI keep-alive ping successful. Response: {}", response);
            
        } catch (Exception e) {
            log.warn("FastAPI keep-alive ping failed: {}. The service might be sleeping.", e.getMessage());
            // Don't throw exception - just log and continue
            // The service will try again in 5 minutes
        }
    }
    
    /**
     * Ping Angular frontend every 5 minutes (300,000 milliseconds) 
     * Offset by 2.5 minutes to avoid hitting both at the same time
     * This runs automatically in the background
     */
    @Scheduled(fixedRate = 300000, initialDelay = 150000) // 5 minutes, start after 2.5 minutes
    public void pingFrontend() {
        // Only ping if URL is configured
        if (frontendUrl == null || frontendUrl.isEmpty()) {
            log.debug("Frontend URL not configured, skipping keep-alive ping");
            return;
        }
        
        try {
            log.info("Pinging Angular frontend to keep it alive: {}", frontendUrl);
            
            // Just ping the root - Angular will handle it
            String response = restTemplate.getForObject(frontendUrl, String.class);
            log.info("Frontend keep-alive ping successful. Response length: {} bytes", 
                    response != null ? response.length() : 0);
            
        } catch (Exception e) {
            log.warn("Frontend keep-alive ping failed: {}. The service might be sleeping.", e.getMessage());
            // Don't throw exception - just log and continue
            // The service will try again in 5 minutes
        }
    }
    @Scheduled(fixedRate = 3600000)
    public void cleanUpExpiredResetCode(){
        try{
            long currentTimeMillis = System.currentTimeMillis();
            resetPasswordCodeJpaRepo.deleteByExpiresAtLessThan(currentTimeMillis);
            log.info("Cleaned up expired reset password codes older than {}", currentTimeMillis);
        }catch(Exception e){
            log.error("Failed to clean up expired reset password codes: {}", e.getMessage());

        }
    }
}
