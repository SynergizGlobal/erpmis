package com.er.erbackend.extract_pdf;

import com.er.erbackend.config.BoqProperties;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.rendering.ImageType;
import org.apache.pdfbox.rendering.PDFRenderer;
import org.apache.pdfbox.text.PDFTextStripper;
import org.springframework.stereotype.Component;

import java.awt.image.BufferedImage;
import java.util.ArrayList;
import java.util.List;

@Component
public class PdfDocumentReader {

    private static final int MIN_TEXT_CHARS = 50;

    public record Result(List<Band> bands, String headerText, int textPages, int ocrPages) {
        public String note() {
            return (textPages + ocrPages) + " pages: " + ocrPages + " OCR, " + textPages + " text layer";
        }
    }

    private final BoqProperties props;

    public PdfDocumentReader(BoqProperties props) { this.props = props; }

    public Result read(byte[] pdf) throws Exception {
        List<Band> all = new ArrayList<>();
        String header = null;
        int textPages = 0, ocrPages = 0;
        OcrCellTextSource ocr = new OcrCellTextSource(props.getTessdataPath(), props.getOcrLanguage());
        GridDetector grid = new GridDetector();

        // --- TEMP DEBUG: how many bands do we print the actual cell text for? ---
        int[] bandTextDumpsLeft = {3}; // stop after the first 3 non-empty pages
        // --- END TEMP DEBUG ---

        try (PDDocument doc = Loader.loadPDF(pdf)) {
            PDFRenderer renderer = new PDFRenderer(doc);
            for (int i = 0; i < doc.getNumberOfPages(); i++) {
                BufferedImage img = renderer.renderImageWithDPI(i, props.getRenderDpi(), ImageType.GRAY);

                // --- TEMP DEBUG: remove once the rotated-PDF issue is diagnosed ---
                int rotation = doc.getPage(i).getRotation();
                boolean pageHasTextLayer = pageHasText(doc, i);
                System.out.println("[DEBUG] page " + (i + 1)
                        + " rotation=" + rotation
                        + " pageHasText=" + pageHasTextLayer
                        + " imgSize=" + img.getWidth() + "x" + img.getHeight());
                if (i < 3) { // dump just the first few pages so this doesn't flood disk
                    // FIX: "/tmp" isn't a valid/writable path in every environment (e.g.
                    // Windows, some containers) — that was throwing IIOException and
                    // aborting the whole extraction before we got any useful output.
                    // Using the JVM's own temp dir instead, and never letting a failure
                    // here stop real processing — this block is diagnostic only.
                    try {
                        java.io.File dir = new java.io.File(System.getProperty("java.io.tmpdir"), "schedule_debug");
                        dir.mkdirs();
                        java.io.File out = new java.io.File(dir, "debug_page" + (i + 1) + ".png");
                        javax.imageio.ImageIO.write(img, "png", out);
                        System.out.println("[DEBUG] wrote " + out.getAbsolutePath());
                    } catch (Exception dumpEx) {
                        System.out.println("[DEBUG] could not write debug image for page "
                                + (i + 1) + ": " + dumpEx);
                    }
                }
                // --- END TEMP DEBUG ---

                CellTextSource source = ocr;
                boolean hasText = pageHasText(doc, i) && doc.getPage(i).getRotation() == 0;
                if (hasText) source = new TextLayerCellTextSource(doc, i, props.getRenderDpi());
                if (hasText) textPages++; else ocrPages++;

                PdfTableReader.PageResult r = new PdfTableReader(grid, source).read(i + 1, img);

                // --- TEMP DEBUG: how many bands/cells did GridDetector actually find ---
                System.out.println("[DEBUG] page " + (i + 1) + " bands=" + r.bands().size()
                        + " firstRuleY=" + r.firstRuleY());
                // --- END TEMP DEBUG ---

                // --- TEMP DEBUG: print the REAL cell text for the first few non-empty
                // pages, so we can see whether OCR is producing readable content or
                // garbled noise for this specific (tilted) file. ---
                if (bandTextDumpsLeft[0] > 0 && !r.bands().isEmpty()) {
                    bandTextDumpsLeft[0]--;
                    System.out.println("[DEBUG] ===== band text for page " + (i + 1) + " =====");
                    for (Band b : r.bands()) {
                        System.out.println("[DEBUG]   band.text()=\"" + b.text() + "\"");
                    }
                }
                // --- END TEMP DEBUG ---

                all.addAll(r.bands());
                if (i == 0 && r.firstRuleY() > 200)
                    header = source.read(r.gray(), new Rect(0, 150, r.gray().getWidth(), r.firstRuleY()), TextKind.RAW);
            }
        } finally {
            
        }
        return new Result(all, header, textPages, ocrPages);
    }

    private static boolean pageHasText(PDDocument doc, int pageIndex) throws Exception {
        PDFTextStripper s = new PDFTextStripper();
        s.setStartPage(pageIndex + 1);
        s.setEndPage(pageIndex + 1);
        return s.getText(doc).strip().length() >= MIN_TEXT_CHARS;
    }
}