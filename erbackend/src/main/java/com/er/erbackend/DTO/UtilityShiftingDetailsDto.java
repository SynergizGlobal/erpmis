package com.er.erbackend.DTO;

public record UtilityShiftingDetailsDto(
        String id,
        String utilityType,
        String utilityCategory,
        String utilityDescription,
        String impactedChainage,
        String locationName,
        String status,
        String affectedStructures,
        String requirementStage,
        String targetDate) {
}
