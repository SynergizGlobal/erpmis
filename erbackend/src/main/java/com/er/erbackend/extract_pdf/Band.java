package com.er.erbackend.extract_pdf;

import java.util.List;
import java.util.stream.Collectors;

/** One horizontal strip of the table (between two horizontal rules) and its cells. */
public record Band(int page, Rect rect, List<Cell> cells) {
    public String text() {
        return cells.stream().map(Cell::text).filter(t -> t != null && !t.isBlank())
                .collect(Collectors.joining(" | "));
    }
    public String cellText(int idx) {
        return idx >= 0 && idx < cells.size() && cells.get(idx).text() != null ? cells.get(idx).text().trim() : "";
    }
}
