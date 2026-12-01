package com.er.erbackend.rfi.dto;

import java.util.List;

import com.er.erbackend.rfi.entity.ChecklistDescription;

public record BulkChecklistDescriptionResponse(
        List<ChecklistDescription> saved,
        List<String> duplicateChecklistDescriptions
) {
}