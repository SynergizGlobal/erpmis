package com.swr.swrbackend.rfi.dto;

import java.util.ArrayList;
import java.util.List;
import lombok.Data;

@Data
public class RFIInspectionChecklistDTO {
    private Long checklistId;
    private Long rfiId;
    private String enclosureId;
    private String rfiDescriptionId;
    private String gradeOfConcrete;
    private List<ChecklistRowDTO> checklistRows = new ArrayList<>();
    private String enclosureName;  
    private String rfiDescription; 
    private String uploadedBy;
}
