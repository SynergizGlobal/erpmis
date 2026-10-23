package com.swr.swrbackend.rfi.dto;

import java.util.List;

import com.swr.swrbackend.rfi.constants.RfiCategory;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class RfiFilterRequestDto {
	
	private Long rfiId;

    private String projectId;

    private String contractId;

    private Integer structureId;

    private String structureType;

    private Integer itemId;

    private String materialId;

    private RfiCategory rfiCategory;

    private Integer qualityOrSafetyId;

    private List<String> filterStatus;

    // Session data
    private String userRole;

    private String userType;

    private String userId;

    private String department;
}