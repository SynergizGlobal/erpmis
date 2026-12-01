package com.er.erbackend.rfi.dto;

import java.util.List;

public record BulkChecklistDescriptionDto(
        List<String> checklistDescriptions
) {
}