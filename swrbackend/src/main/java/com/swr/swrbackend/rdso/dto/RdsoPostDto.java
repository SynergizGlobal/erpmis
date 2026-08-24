package com.swr.swrbackend.rdso.dto;

import java.time.Instant;

public record RdsoPostDto(Long id, Long drawingId, String userId, Long parentId,
        String postType, String content, Instant createdAt) { }
