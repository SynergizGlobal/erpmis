package com.er.erbackend.DTO;

public record ReferenceDto(
        Long id,
        String title,
        String referenceNumber,
        String discipline,
        String documentType,
        String fileName) {
}
