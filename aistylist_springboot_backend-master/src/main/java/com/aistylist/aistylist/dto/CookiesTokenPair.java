package com.aistylist.aistylist.dto;

import org.springframework.http.ResponseCookie;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;

@Data
@AllArgsConstructor
@Builder
public class CookiesTokenPair {
    private ResponseCookie accessTokenCookie;
    private ResponseCookie refreshTokenCookie;
    
}
