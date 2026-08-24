package com.swr.swrbackend.rdso.dto;

public record CreateRdsoPostRequest(
        Long drawingId,
        String postType,
        String content,
        Long parentId) { }
