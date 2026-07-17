package com.swr.swrbackend.rfi.dto;

import lombok.Data;

@Data
public class ChecklistItemsDTO {

    private Long checklistDescId;
    private String checklistDescription;
    private String contractorStatus;
    private String engineerStatus;
    private String contractorRemarks;
    private String engineerRemark;
}
