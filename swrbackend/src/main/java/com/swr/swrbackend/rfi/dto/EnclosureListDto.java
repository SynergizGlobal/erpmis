package com.swr.swrbackend.rfi.dto;

public record EnclosureListDto(
        Long id,
        String encloserName,
        String checkListTitle,
        String action,
        String rfiCategory,
        Boolean usedInRfiDescription
) {
}
