package com.aistylist.aistylist.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class ReferenceItem {
    private String imageBase64;
    private String name;
    private String category;
    private String color;
}
