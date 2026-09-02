package com.swr.swrbackend.rdso.dto;

public record RdsoDrawingDto(Long id, Long subheadId, String subheadName, String drawingKey,
                             String name, String description, String sourceUrl,
                             Long fileSize, Long fileId, String status) { }
