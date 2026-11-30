package com.aistylist.aistylist.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class AiStylistRequest {
    private String image_b64;
    private String occasion;
    private String shopContext;
    private String language; // injected catalog context for shop mode
    private java.util.List<ReferenceItem> referenceItems; // real catalog product photos, labeled with name/category/color
}
