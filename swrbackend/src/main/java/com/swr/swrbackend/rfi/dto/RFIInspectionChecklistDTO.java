package com.swr.swrbackend.rfi.dto;

import java.util.ArrayList;
import java.util.List;
import lombok.Data;

@Data
public class RFIInspectionChecklistDTO {
    private Long checklistId;
    private Long rfiId;
    private Long enclosureId;
    private Long rfiDescriptionId;
    private String gradeOfConcrete;
    private List<ChecklistRowDTO> checklistRows = new ArrayList<>();
    private String enclosureName;   // optional, display only now
    private String rfiDescription;  // optional, display only now
    private String uploadedBy;
}
