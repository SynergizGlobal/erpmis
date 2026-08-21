package com.swr.swrbackend.rfi.dto;

import java.util.List;

public record BulkChecklistDescriptionDto(
        List<String> checklistDescriptions
) {
}