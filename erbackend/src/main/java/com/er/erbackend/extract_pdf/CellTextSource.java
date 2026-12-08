package com.er.erbackend.extract_pdf;

import java.awt.image.BufferedImage;

/** Reads the text inside one table cell. Implementations: OCR (scanned page) or PDF text layer. */
public interface CellTextSource {
    String read(BufferedImage page, Rect cell, TextKind kind) throws Exception;
}
