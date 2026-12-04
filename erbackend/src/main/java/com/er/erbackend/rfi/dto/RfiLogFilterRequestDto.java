package com.er.erbackend.rfi.dto;

import java.util.List;

import com.er.erbackend.rfi.constants.RfiCategory;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class RfiLogFilterRequestDto {

    private Long rfiId;
    private String projectId;
    private String contractId;
    private Integer structureId;
    private String structureType;

    // Comma-separated selected component values.
    private String componentId;

    // Comma-separated selected element values.
    private String elementId;

    private Integer itemId;
    private String materialId;
    private RfiCategory rfiCategory;
    private Integer qualityOrSafetyId;
    private List<String> filterStatus;

    // Session data
    private String userName;
    private String userRole;
    private String userId;
    private String userType;
    private String department;
}
