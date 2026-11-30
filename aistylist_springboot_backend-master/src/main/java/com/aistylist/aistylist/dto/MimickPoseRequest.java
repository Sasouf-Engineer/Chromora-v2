package com.aistylist.aistylist.dto;

import lombok.AllArgsConstructor;
import lombok.Data;

@Data
@AllArgsConstructor
public class MimickPoseRequest {

    private String target_image_b64;
    private String source_image_b64;
    
}
