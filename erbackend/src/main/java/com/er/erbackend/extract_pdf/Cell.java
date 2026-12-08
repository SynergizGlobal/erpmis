package com.er.erbackend.extract_pdf;

public record Cell(Rect rect, String text) {
    public boolean blank() { return text == null || text.isBlank(); }
}
