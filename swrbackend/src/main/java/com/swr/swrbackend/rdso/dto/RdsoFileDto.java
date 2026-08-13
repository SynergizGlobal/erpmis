package com.swr.swrbackend.rdso.dto;

public record RdsoFileDto(Long id, Long drawingId, String originalFileName,
                          String contentType, Long fileSize, boolean current) { }
