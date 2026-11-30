package com.aistylist.aistylist.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class VirtualTryOnRequest {
    private String human_byte_string; // base64 string
    private String product_byte_string; // base64 string
}