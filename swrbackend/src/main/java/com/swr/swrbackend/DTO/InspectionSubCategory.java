package com.swr.swrbackend.DTO;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class InspectionSubCategory {
    private Long inspSubCategoryId;
    private Long itemIdFk;       
    private Long categoryIdFk;    
    private String subCategory;   
    private String itemName;
    private String categoryName;
    private String structureTypeFk;

    
}
 