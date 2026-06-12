package com.swr.swrbackend.reference.model;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class InspectionTestParameter {
 
    private Long inspTestParameterId;
    private Long itemIdFk;               
    private Long categoryIdFk;         
    private Long itemSubCategoryIdFk;   
    private String testDescription;   
    private String acceptanceCriteria; 
    private String unitOfMeasure;       
    private String frequency;         
    private String itemName;
    private String categoryName;
    private String subCategoryName;
    private String  structureTypeFk;
}