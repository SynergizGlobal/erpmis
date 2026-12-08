package com.er.erbackend.extract_pdf;
import java.awt.Graphics2D;
import java.awt.image.BufferedImage;
import java.awt.image.DataBufferByte;
import java.util.ArrayList;
import java.util.List;

/**
 * Finds the ruled table grid of a page image using line projections (no OpenCV needed).
 * Horizontal rules split the page into bands; vertical rules inside a band split it into cells.
 */
public final class GridDetector {

    private final int lineDark;       // gray value below which a pixel counts as "line"
    private final int inkDark;        // gray value below which a pixel counts as "ink" (for blank test)
    private final int gapTol;         // allowed gap (px) inside a line, for slightly broken scans
    private final double minHRuleFrac;// horizontal rule must be at least this fraction of page width
    private final double vRuleFrac;   // vertical rule must cover this fraction of band height
    private final int minBandH;

    public GridDetector() { this(110, 160, 3, 0.5, 0.85, 14); }

    public GridDetector(int lineDark, int inkDark, int gapTol, double minHRuleFrac, double vRuleFrac, int minBandH) {
        this.lineDark = lineDark; this.inkDark = inkDark; this.gapTol = gapTol;
        this.minHRuleFrac = minHRuleFrac; this.vRuleFrac = vRuleFrac; this.minBandH = minBandH;
    }

    /** Result for one page. */
    public record Grid(BufferedImage gray, int left, int right, List<Rect> bands, int firstRuleY) {}

    public static BufferedImage toGray(BufferedImage src) {
        if (src.getType() == BufferedImage.TYPE_BYTE_GRAY) return src;
        BufferedImage g = new BufferedImage(src.getWidth(), src.getHeight(), BufferedImage.TYPE_BYTE_GRAY);
        Graphics2D gr = g.createGraphics();
        gr.drawImage(src, 0, 0, null);
        gr.dispose();
        return g;
    }

    private static int[] px(BufferedImage g) {
        byte[] d = ((DataBufferByte) g.getRaster().getDataBuffer()).getData();
        int[] out = new int[d.length];
        for (int i = 0; i < d.length; i++) out[i] = d[i] & 0xFF;
        return out;
    }

    public Grid detect(BufferedImage src) {
        BufferedImage g = toGray(src);
        int w = g.getWidth(), h = g.getHeight();
        int[] p = px(g);
        int minLen = (int) (w * minHRuleFrac);

        // 1. horizontal rule candidates: per row the longest dark run (gaps <= gapTol allowed)
        List<int[]> cand = new ArrayList<>(); // y, xStart, xEnd
        for (int y = 0; y < h; y++) {
            int best = 0, bs = 0, be = 0, rs = -1, last = -1;
            int row = y * w;
            for (int x = 0; x < w; x++) {
                if (p[row + x] < lineDark) {
                    if (rs < 0 || x - last > gapTol + 1) { rs = x; }
                    last = x;
                    if (last - rs > best) { best = last - rs; bs = rs; be = last; }
                }
            }
            if (best >= minLen) cand.add(new int[]{y, bs, be});
        }
        if (cand.isEmpty()) return new Grid(g, 0, w, List.of(), 0);

        // 2. merge consecutive rows (thick lines) into single rules
        List<int[]> rules = new ArrayList<>(); // y, xStart, xEnd
        int i = 0;
        while (i < cand.size()) {
            int j = i, xs = cand.get(i)[1], xe = cand.get(i)[2];
            while (j + 1 < cand.size() && cand.get(j + 1)[0] - cand.get(j)[0] <= 3) {
                j++; xs = Math.min(xs, cand.get(j)[1]); xe = Math.max(xe, cand.get(j)[2]);
            }
            rules.add(new int[]{(cand.get(i)[0] + cand.get(j)[0]) / 2, xs, xe});
            i = j + 1;
        }
        int left = Integer.MAX_VALUE, right = 0;
        for (int[] r : rules) { left = Math.min(left, r[1]); right = Math.max(right, r[2]); }

        // 3. bands between consecutive rules
        List<Rect> bands = new ArrayList<>();
        for (int k = 0; k + 1 < rules.size(); k++) {
            int y0 = rules.get(k)[0] + 2, y1 = rules.get(k + 1)[0] - 1;
            if (y1 - y0 >= minBandH) bands.add(new Rect(left, y0, right, y1));
        }
        return new Grid(g, left, right, bands, rules.get(0)[0]);
    }

    /** Vertical rule x-positions inside a band, including the outer edges. */
    public List<Integer> verticalRules(BufferedImage gray, Rect band) {
        int w = gray.getWidth();
        int[] row = null;
        byte[] d = ((DataBufferByte) gray.getRaster().getDataBuffer()).getData();
        int y0 = band.y0() + 3, y1 = band.y1() - 3;
        int need = (int) ((y1 - y0) * vRuleFrac);
        List<Integer> hits = new ArrayList<>();
        for (int x = Math.max(0, band.x0() - 3); x < Math.min(w, band.x1() + 4); x++) {
            int best = 0, rs = -1, last = -1;
            for (int y = y0; y < y1; y++) {
                if ((d[y * w + x] & 0xFF) < lineDark) {
                    if (rs < 0 || y - last > gapTol + 1) rs = y;
                    last = y;
                    if (last - rs > best) best = last - rs;
                }
            }
            if (best >= need) hits.add(x);
        }
        // merge adjacent x's
        List<Integer> rules = new ArrayList<>();
        int i = 0;
        while (i < hits.size()) {
            int j = i;
            while (j + 1 < hits.size() && hits.get(j + 1) - hits.get(j) <= 3) j++;
            rules.add((hits.get(i) + hits.get(j)) / 2);
            i = j + 1;
        }
        if (rules.isEmpty() || rules.get(0) - band.x0() > 8) rules.add(0, band.x0());
        if (band.x1() - rules.get(rules.size() - 1) > 8) rules.add(band.x1());
        return rules;
    }

    public List<Rect> cells(BufferedImage gray, Rect band) {
        List<Integer> v = verticalRules(gray, band);
        List<Rect> out = new ArrayList<>();
        for (int k = 0; k + 1 < v.size(); k++) {
            if (v.get(k + 1) - v.get(k) >= 10) out.add(new Rect(v.get(k), band.y0(), v.get(k + 1), band.y1()));
        }
        return out;
    }

    /** True when the cell interior has (almost) no ink. */
    public boolean isBlank(BufferedImage gray, Rect c) {
        int w = gray.getWidth();
        byte[] d = ((DataBufferByte) gray.getRaster().getDataBuffer()).getData();
        int ink = 0;
        for (int y = c.y0() + 5; y < c.y1() - 5; y++)
            for (int x = c.x0() + 5; x < c.x1() - 5; x++)
                if ((d[y * w + x] & 0xFF) < inkDark && ++ink > 25) return false;
        return true;
    }
}
