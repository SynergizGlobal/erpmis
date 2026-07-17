package com.swr.swrbackend.rfi.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class ChecklistTableDataDTO {

    private String rfiDescription;
    private String enclosureName;
    private String gradeOfConcrete;
    private String checklistDescription;
    private String conStatus;
    private String aeStatus;
    private String contractorRemark;
    private String aeRemark;
}
