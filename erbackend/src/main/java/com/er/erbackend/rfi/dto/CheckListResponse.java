package com.er.erbackend.rfi.dto;

import lombok.Data;

@Data
public class CheckListResponse {
	String gradeOfConcrete;
	String enclosureName;
    Long checklistDescId;
    String checklistDescription;
    String contractorStatus;
    String engineerStatus;
    String contractorRemarks;
    String engineerRemark;

}