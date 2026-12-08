package com.er.erbackend.extract_pdf;

import java.util.ArrayList;
import java.util.List;

/** Turns the raw OCR lines of one cell into the cell value. Shared by every CellTextSource. */
public final class CellText {
    private CellText() {}

    public static String join(List<String> rawLines, TextKind kind) {
        List<String> lines = new ArrayList<>();
        for (String l : rawLines) {
            String s = l == null ? "" : l.strip();
            if (!s.isEmpty()) lines.add(s);
        }
        switch (kind) {
            case NUMBER -> { return String.join("", lines.stream().map(CellText::digits).filter(s -> !s.isEmpty()).toList()); }
            case CODE -> {
                StringBuilder sb = new StringBuilder();
                for (String l : lines) {
                    String d = digits(l);
                    if (d.isEmpty()) continue;
                    if (sb.length() > 0) {
                        String prev = sb.toString();
                        boolean prevDotted = prev.indexOf(46) >= 0 && !prev.endsWith(".");
                        if (prevDotted && !d.startsWith(".")) sb.append((char) 46);   // the wrap happened right before a dot
                    }
                    sb.append(d);
                }
                return sb.toString();
            }
            case RAW -> { return String.join("\n", lines); }
            case WORD -> { return String.join("", lines).replaceAll("[^A-Za-z0-9\\-]", ""); }
            default -> { return decode(String.join(" ", lines)).replaceAll("\\s+", " ").strip(); }
        }
    }

    /** Characters Tesseract confuses with digits, mapped back; everything else is dropped. */
    static String digits(String s) {
        StringBuilder sb = new StringBuilder();
        for (char c : s.toCharArray()) {
            switch (c) {
                case 108, 73, 124, 33, 105, 106 -> sb.append((char) 49);   // l I | ! i j  -> 1
                case 79, 111, 81, 68 -> sb.append((char) 48);              // O o Q D -> 0
                case 83, 115 -> sb.append((char) 53);                      // S s -> 5
                case 66 -> sb.append((char) 56);                           // B -> 8
                case 44 -> { /* thousands separator */ }
                default -> { if ((c >= 48 && c <= 57) || c == 46) sb.append(c); }
            }
        }
        return sb.toString();
    }

    public static String decode(String s) {
        return s.replace("&amp;", "&").replace("&lt;", "<").replace("&gt;", ">");
    }
}
