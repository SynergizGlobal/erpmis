package com.er.erbackend.rdso.dto;

import java.time.Instant;

import com.fasterxml.jackson.annotation.JsonFormat;

/**
 * {@code available} is false when the DB row exists but its bytes are not in
 * this server's RDSO storage (e.g. the file was downloaded by a crawler on
 * another machine sharing the same database) - the UI disables view/download
 * for it instead of linking to a 404.
 */
public record RdsoFileDto(Long id, Long drawingId, String originalFileName,
                          String contentType, Long fileSize, boolean current,
                          @JsonFormat(shape = JsonFormat.Shape.STRING) Instant downloadedAt,
                          boolean available) { }
