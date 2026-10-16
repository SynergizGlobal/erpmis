package com.swr.swrbackend.rfi.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class RfiChecklistItemDTO {
    private Long id;
    private String description;
    private String contractorStatus;
    private String engineerStatus;
    private String contractorRemark;
    private String aeRemark;
}
