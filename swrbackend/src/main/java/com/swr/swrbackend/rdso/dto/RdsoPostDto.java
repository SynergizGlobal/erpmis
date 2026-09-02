package com.swr.swrbackend.rdso.dto;

import java.time.Instant;

import com.fasterxml.jackson.annotation.JsonFormat;

public record RdsoPostDto(Long id, Long drawingId, String userId, Long parentId,
        String postType, String content,
        @JsonFormat(shape = JsonFormat.Shape.STRING) Instant createdAt) { }
