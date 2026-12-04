package com.er.erbackend.DTO;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RfiTestRequest {
    private Long rfiId;
    private String rfiNo;
    private LocalDate rfiDate;
    private String projectId;
    private Long sectionId;
    private String contractId;
    private String activity;
    private String structureType;
    private String locationDetails;
    private String description;
    private String engineerName;
    private String contractorName;
    private String component;
    private String element;
}
