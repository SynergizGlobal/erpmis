package com.er.erbackend.extract_pdf;

import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.util.ArrayList;
import java.util.List;

/**
 * Prepares a cell crop for OCR. Narrow columns wrap numbers over several lines ("23924" / ".11");
 * OCR loses the leading dot of the second line. For numbers, codes and single words the text lines are
 * therefore cut out and stitched side by side into one line before OCR. Free text is left as is.
 */
public final class CellImages {
    private CellImages() {}

    private static final int INK = 160;
    private static final int PAD = 14;
    private static final int SHADE = 150;

    /** Page segmentation mode to use with the prepared image (7 = single line, 6 = block). */
    public static int psm(TextKind kind) {
        return switch (kind) { case NUMBER, CODE, WORD -> 7; default -> 6; };
    }

    public static BufferedImage prepare(BufferedImage gray, Rect c, TextKind kind) {
        BufferedImage inner = gray.getSubimage(c.x0() + 4, c.y0() + 4, c.w() - 8, c.h() - 8);
        BufferedImage src = (kind == TextKind.NUMBER || kind == TextKind.CODE || kind == TextKind.WORD)
                ? stitch(inner) : inner;
        BufferedImage canvas = new BufferedImage(src.getWidth() + 2 * PAD, src.getHeight() + 2 * PAD, BufferedImage.TYPE_BYTE_GRAY);
        Graphics2D g = canvas.createGraphics();
        g.setColor(Color.WHITE);
        g.fillRect(0, 0, canvas.getWidth(), canvas.getHeight());
        g.drawImage(src, PAD, PAD, null);
        g.dispose();
        // drop grey / coloured cell shading: everything lighter than the threshold becomes white
        for (int yy = 0; yy < canvas.getHeight(); yy++)
            for (int xx = 0; xx < canvas.getWidth(); xx++)
                if (canvas.getRaster().getSample(xx, yy, 0) > SHADE) canvas.getRaster().setSample(xx, yy, 0, 255);
        BufferedImage big = new BufferedImage(canvas.getWidth() * 2, canvas.getHeight() * 2, BufferedImage.TYPE_BYTE_GRAY);
        Graphics2D g2 = big.createGraphics();
        g2.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BICUBIC);
        g2.drawImage(canvas, 0, 0, big.getWidth(), big.getHeight(), null);
        g2.dispose();
        return big;
    }

    /** Cuts the text lines out of the crop and places them next to each other. */
    static BufferedImage stitch(BufferedImage img) {
        int w = img.getWidth(), h = img.getHeight();
        boolean[] rowInk = new boolean[h];
        for (int y = 0; y < h; y++)
            for (int x = 0; x < w; x++)
                if ((img.getRaster().getSample(x, y, 0)) < INK) { rowInk[y] = true; break; }
        List<int[]> lines = new ArrayList<>();   // y0, y1
        int y = 0;
        while (y < h) {
            if (!rowInk[y]) { y++; continue; }
            int s = y, lastInk = y;
            while (y < h && (rowInk[y] || y - lastInk <= 5)) { if (rowInk[y]) lastInk = y; y++; }
            lines.add(new int[]{s, lastInk});
        }
        if (lines.size() <= 1) return img;

        List<BufferedImage> parts = new ArrayList<>();
        int totalW = 0, maxH = 0;
        for (int[] ln : lines) {
            int x0 = w, x1 = -1;
            for (int yy = ln[0]; yy <= ln[1]; yy++)
                for (int x = 0; x < w; x++)
                    if (img.getRaster().getSample(x, yy, 0) < INK) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); }
            if (x1 < x0) continue;
            BufferedImage part = img.getSubimage(x0, ln[0], x1 - x0 + 1, ln[1] - ln[0] + 1);
            parts.add(part); totalW += part.getWidth() + 3; maxH = Math.max(maxH, part.getHeight());
        }
        BufferedImage out = new BufferedImage(Math.max(totalW, 1), Math.max(maxH, 1), BufferedImage.TYPE_BYTE_GRAY);
        Graphics2D g = out.createGraphics();
        g.setColor(Color.WHITE);
        g.fillRect(0, 0, out.getWidth(), out.getHeight());
        int x = 0;
        for (BufferedImage p : parts) {
            // align on the baseline of the first line: dots and digits sit at the bottom of the line
            g.drawImage(p, x, out.getHeight() - p.getHeight(), null);
            x += p.getWidth() + 3;
        }
        g.dispose();
        return out;
    }
}
