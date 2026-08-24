package com.swr.swrbackend.rfi.dto;

public record EnclosureListDto(
        Long id,
        String encloserName,
        String action,
        String rfiCategory,
        Boolean usedInRfiDescription
) {
}
