package com.aistylist.aistylist.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import java.util.List;
@Data
@AllArgsConstructor
public class ColorsCoherenceRequest {
    private List<String> colors;

    
}
