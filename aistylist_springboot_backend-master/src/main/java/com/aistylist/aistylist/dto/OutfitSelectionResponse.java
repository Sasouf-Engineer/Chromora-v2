package com.aistylist.aistylist.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class OutfitSelectionResponse {
    private List<Long> selectedItemIds;
    private String stylingNotes;
}
