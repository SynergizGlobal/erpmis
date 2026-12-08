package com.er.erbackend.extract_pdf;


import org.apache.pdfbox.pdmodel.PDDocument;

import org.apache.pdfbox.text.PDFTextStripper;
import org.apache.pdfbox.text.TextPosition;

import java.awt.image.BufferedImage;
import java.io.IOException;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

/**
 * Cell text taken from the PDF text layer instead of OCR (pages of digitally produced PDFs).
 * The table grid still comes from the rendered page image, so the same parser works for both kinds of page.
 * Word coordinates are converted from PDF points to the pixels of the rendered image.
 *
 * Note: pages with a /Rotate entry are not handled here; such pages fall back to OCR (see PdfDocumentReader).
 */
public final class TextLayerCellTextSource implements CellTextSource {

    private record Word(String text, float cx, float cy) {}

    private final List<Word> words;

    public TextLayerCellTextSource(PDDocument doc, int pageIndex, double dpi) throws IOException {
        final double scale = dpi / 72.0;
        final List<Word> found = new ArrayList<>();
        PDFTextStripper stripper = new PDFTextStripper() {
            @Override
            protected void writeString(String text, List<TextPosition> pos) {
                StringBuilder sb = new StringBuilder();
                float x0 = 0, x1 = 0, y = 0;
                boolean open = false;
                for (TextPosition tp : pos) {
                    String u = tp.getUnicode();
                    if (u == null || u.isBlank()) {
                        if (open) { found.add(word(sb, x0, x1, y, scale)); sb.setLength(0); open = false; }
                        continue;
                    }
                    if (!open) { x0 = tp.getXDirAdj(); open = true; }
                    x1 = tp.getXDirAdj() + tp.getWidthDirAdj();
                    y = tp.getYDirAdj() - tp.getHeightDir() / 2f;
                    sb.append(u);
                }
                if (open) found.add(word(sb, x0, x1, y, scale));
            }
        };
        stripper.setSortByPosition(true);
        stripper.setStartPage(pageIndex + 1);
        stripper.setEndPage(pageIndex + 1);
        stripper.getText(doc);
        this.words = found;
    }

    private static Word word(StringBuilder sb, float x0, float x1, float y, double scale) {
        return new Word(sb.toString(), (float) (((x0 + x1) / 2f) * scale), (float) (y * scale));
    }

    @Override
    public String read(BufferedImage page, Rect cell, TextKind kind) {
        List<Word> in = new ArrayList<>();
        for (Word w : words)
            if (w.cx >= cell.x0() && w.cx < cell.x1() && w.cy >= cell.y0() && w.cy < cell.y1()) in.add(w);
        in.sort(Comparator.<Word>comparingDouble(w -> Math.round(w.cy / 8.0)).thenComparingDouble(w -> w.cx));

        List<String> lines = new ArrayList<>();
        StringBuilder cur = new StringBuilder();
        long curRow = Long.MIN_VALUE;
        for (Word w : in) {
            long row = Math.round(w.cy / 8.0);
            if (curRow != Long.MIN_VALUE && row != curRow) { lines.add(cur.toString()); cur.setLength(0); }
            if (cur.length() > 0) cur.append(' ');
            cur.append(w.text);
            curRow = row;
        }
        if (cur.length() > 0) lines.add(cur.toString());
        return CellText.join(lines, kind);
    }
}
