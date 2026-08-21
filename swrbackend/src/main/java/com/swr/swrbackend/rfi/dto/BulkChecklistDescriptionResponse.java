package com.swr.swrbackend.rfi.dto;

import java.util.List;

import com.swr.swrbackend.rfi.entity.ChecklistDescription;

public record BulkChecklistDescriptionResponse(
        List<ChecklistDescription> saved,
        List<String> duplicateChecklistDescriptions
) {
}