package com.er.erbackend.rfi.dto;

import java.util.List;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class RfiValidationHistoryDTO {

    private Long id;
    private String validationType;
    private String senderName;
    private String validatorName;
    private String status;
    private String sentOn;
    private String validatedOn;
    private String remarks;
    private String comment;
    
    private List<ValidationSiteImageProjection> siteImages;
    private List<ValidationFileProjection> files;

}