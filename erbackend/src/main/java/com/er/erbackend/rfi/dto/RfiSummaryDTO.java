package com.er.erbackend.rfi.dto;

import java.util.ArrayList;
import java.util.List;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class RfiSummaryDTO {
    private Long id;
    private String rfiNo;
    private String projectId;
    private String projectName;
    private String contractId;
    private String contractName;
    private String rfiCategory;
    private String rfiStatus;
    private String dateOfSubmission;
    private String dateOfInspection;
    private String activityDetails;
    private String materials;
    private String structureType;
    private String structure;
    private String component;   
    private String element;     
    private String rfiDescription;
    private String chainageFrom;
    private String chainageTo;
    private String layer;
    private String raisedBy;    
    private String inspectedBy;
    private String verifiedBy;
    private String validatedByPM;
    private String validatedByTL;
    private String validatedBySSE;
    private String validatedByAXEN;
    private String validatedByDyCE;
    private List<RfiMeasurementDTO> measurements = new ArrayList<>();
}
