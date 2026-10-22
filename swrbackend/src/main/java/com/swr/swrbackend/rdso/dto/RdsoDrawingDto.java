package com.swr.swrbackend.rdso.dto;

/**
 * {@code hasCurrentFile} / {@code hasArchivedFile} are independent facts, not
 * an either/or status: a drawing whose file was just superseded by a newer
 * revision has BOTH a current file and an archived (older) one at the same
 * time, and should match a "Current" filter and an "Archived" filter alike.
 */
public record RdsoDrawingDto(Long id, Long subheadId, String subheadName, String drawingKey,
                             String name, String description, String sourceUrl,
                             Long fileSize, Long fileId, boolean hasCurrentFile, boolean hasArchivedFile) { }
