package com.er.erbackend.rfi.dto;

public record EnclosureListDto(
        Long id,
        String encloserName,
        String action,
        String rfiCategory,
        Boolean usedInRfiDescription
) {
}
