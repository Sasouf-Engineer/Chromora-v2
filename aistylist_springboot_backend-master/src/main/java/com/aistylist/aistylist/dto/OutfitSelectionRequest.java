package com.aistylist.aistylist.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class OutfitSelectionRequest {
    private String image_b64;
    private String occasion;
    private String mode;          // "shop" (brand's catalog picks a full outfit) or "complete" (only missing pieces)
    private String catalogItemsJson; // compact JSON array of eligible catalog items: [{id,name,category,color,price,brand}]
    private String language;
}
