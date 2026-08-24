package com.swr.swrbackend.rdso.dto;

public record CreateRdsoDocumentRequest(
        String drawingKey,
        String name,
        String description,
        Long subheadId,
        String sourceUrl,
        String fileUrl,
        String fileName) {
}
