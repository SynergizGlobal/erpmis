package com.swr.swrbackend.DTO;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class QualityInspectionRequestDTO {
	
    private String userId;
    private String userType;     
    private String userRoleCode;    
    private String userTypeFk;
    private String projectIdFk;       
    private String contractIdFk;
    private String structureTypeFk;
}