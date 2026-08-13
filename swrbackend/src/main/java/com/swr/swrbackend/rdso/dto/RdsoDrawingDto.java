package com.swr.swrbackend.rdso.dto;

public record RdsoDrawingDto(Long id, Long subheadId, String drawingKey,
                             String name, String description, String sourceUrl) { }
