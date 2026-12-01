package com.er.erbackend.rdso.dto;

public record CreateRdsoPostRequest(
        Long drawingId,
        String postType,
        String content,
        Long parentId) { }
