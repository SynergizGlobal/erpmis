package com.er.erbackend.extract_pdf;

import java.awt.image.BufferedImage;
import java.util.ArrayList;
import java.util.List;

/**
 * Turns one page image into bands of cells with text. Which text source is used (OCR or PDF text layer)
 * is decided by the caller. Only the cells that are needed are read, to keep OCR time down.
 */
public final class PdfTableReader {

    /** Item rows have this many (or more) columns: SN, type, code, qty, unit, rate, basic, escl, advt, ... */
    static final int ITEM_COLS = 9;

    private final GridDetector grid;
    private final CellTextSource source;

    public PdfTableReader(GridDetector grid, CellTextSource source) {
        this.grid = grid; this.source = source;
    }

    public record PageResult(List<Band> bands, int firstRuleY, int left, int right, BufferedImage gray) {}

    public PageResult read(int pageNo, BufferedImage image) throws Exception {
        GridDetector.Grid g = grid.detect(image);
        List<Band> out = new ArrayList<>();
        for (Rect b : g.bands()) {
            List<Rect> cells = grid.cells(g.gray(), b);
            List<Cell> read = new ArrayList<>();
            if (cells.size() <= 2) {
                // FIX: this used to read ONLY the single widest cell by rect width, and
                // discard every other cell's text unconditionally — on the assumption that
                // a 2-column band is always "merged serial-number cell (narrow) + paragraph
                // (wide)". That assumption breaks for a genuine 2-column "label | value" row
                // — e.g. Schedule-G's department summary table ("Civil and track works" |
                // "88.350% ... of the Contract Price of SCH-G") — where the narrow cell is
                // itself the meaningful data (the department name), not noise. Discarding it
                // unconditionally silently deleted that text before it ever reached the
                // parser; no amount of regex fixing downstream could recover it.
                //
                // Fix: read every cell that actually has ink (isBlank() check), not just the
                // widest one. A true merged serial-number placeholder cell is typically
                // blank/empty in bands where it isn't meaningful, so this still skips real
                // noise — it just stops discarding a narrow cell purely for being narrow.
                for (Rect c : cells) {
                    if (!grid.isBlank(g.gray(), c)) {
                        read.add(new Cell(c, source.read(g.gray(), c, TextKind.BLOCK)));
                    } else {
                        read.add(new Cell(c, ""));
                    }
                }
                if (cells.isEmpty()) read.add(new Cell(b, source.read(g.gray(), b, TextKind.BLOCK)));
            } else {
                boolean itemLike = cells.size() >= ITEM_COLS;
                String first = "";
                // classify the band from its 1st/2nd text cell
                int probe = itemLike ? 1 : 0;
                if (!grid.isBlank(g.gray(), cells.get(probe)))
                    first = source.read(g.gray(), cells.get(probe), TextKind.LINE);
                boolean header = itemLike && first.toLowerCase().contains("item");
                boolean schType = first.toLowerCase().replace(" ", "").startsWith("sch.type");
                for (int i = 0; i < cells.size(); i++) {
                    Rect c = cells.get(i);
                    if (i == probe && !first.isEmpty() && !(itemLike && !header)) { read.add(new Cell(c, first)); continue; }
                    if (header || grid.isBlank(g.gray(), c)) { read.add(new Cell(c, i == probe ? first : "")); continue; }
                    read.add(new Cell(c, source.read(g.gray(), c, kindFor(itemLike, schType, i))));
                }
            }
            out.add(new Band(pageNo, b, read));
        }
        return new PageResult(out, g.firstRuleY(), g.left(), g.right(), g.gray());
    }

    private static TextKind kindFor(boolean itemLike, boolean schType, int idx) {
        if (itemLike) {
            return switch (idx) {
                case 1, 4 -> TextKind.WORD;            // item type, qty unit
                case 2 -> TextKind.CODE;               // item code
                case 3, 5, 6, 8 -> TextKind.NUMBER;    // qty, unit rate, basic value, advt value
                default -> TextKind.LINE;              // escl text ("0 At Par"), bid columns
            };
        }
        if (schType) {
            return switch (idx) {
                case 2, 3, 5, 6 -> TextKind.NUMBER;    // advt value, bid %, bid amount, sch bid total
                default -> TextKind.LINE;
            };
        }
        return TextKind.LINE;
    }
}