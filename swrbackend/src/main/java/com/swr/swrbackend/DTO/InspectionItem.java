package com.swr.swrbackend.DTO;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class InspectionItem {
    private Long itemId;
    private String structureTypeFk;
    private String itemCode;
    private String itemName;
}
