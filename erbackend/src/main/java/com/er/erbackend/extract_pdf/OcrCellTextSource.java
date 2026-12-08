package com.er.erbackend.extract_pdf;

import net.sourceforge.tess4j.Tesseract;

import java.awt.image.BufferedImage;
import java.util.Arrays;

/**
 * Reads cell text with Tesseract (Tess4J). A Tesseract instance is NOT thread-safe, so create one
 * OcrCellTextSource per extraction job and do not share it between threads.
 */
public final class OcrCellTextSource implements CellTextSource {

    private static final String DIGITS = "0123456789.,lI|";   // l, I, | are mapped back to 1 by CellText

    private final Tesseract tess;

    public OcrCellTextSource(String tessdataPath, String language) {
        tess = new Tesseract();
        if (tessdataPath != null && !tessdataPath.isBlank()) tess.setDatapath(tessdataPath);
        tess.setLanguage(language == null || language.isBlank() ? "eng" : language);
        tess.setVariable("user_defined_dpi", "300");
    }

    @Override
    public String read(BufferedImage page, Rect cell, TextKind kind) throws Exception {
        BufferedImage img = CellImages.prepare(page, cell, kind);
        tess.setPageSegMode(CellImages.psm(kind));
        tess.setVariable("tessedit_char_whitelist",
                (kind == TextKind.NUMBER || kind == TextKind.CODE) ? DIGITS : "");
        String raw = tess.doOCR(img);
        return CellText.join(Arrays.asList(raw.strip().split("\\R+")), kind);
    }
}
