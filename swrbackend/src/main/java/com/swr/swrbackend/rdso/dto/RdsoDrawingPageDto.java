package com.swr.swrbackend.rdso.dto;

import java.util.List;

/**
 * One page of the flat drawing list for the Revision Monitor screen.
 * {@code total} is the filtered row count; {@code currentFiles} /
 * {@code archivedFiles} are the catalog-wide file totals for the summary
 * cards.
 */
public record RdsoDrawingPageDto(List<RdsoDrawingDto> items, long total, int page, int size,
                                 long currentFiles, long archivedFiles) { }
