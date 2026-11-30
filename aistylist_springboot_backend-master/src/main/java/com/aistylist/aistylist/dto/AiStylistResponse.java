package com.aistylist.aistylist.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.util.List;
import java.util.Map;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class AiStylistResponse {
    private String image_b64;
    private String report;
    private List<Map<String, Object>> taggedItems; // filled by Spring after parsing
}
