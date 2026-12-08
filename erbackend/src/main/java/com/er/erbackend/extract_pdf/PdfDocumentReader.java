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

/**
 * Reads a table-style PDF page by page. Pages are rendered one at a time and released, so a 40 page
 * document does not need 40 page images in memory.
 */
@Component
public class PdfDocumentReader {

    /** Pages with fewer characters than this are treated as scans. */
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

        try (PDDocument doc = Loader.loadPDF(pdf)) {
            PDFRenderer renderer = new PDFRenderer(doc);
            for (int i = 0; i < doc.getNumberOfPages(); i++) {
                BufferedImage img = renderer.renderImageWithDPI(i, props.getRenderDpi(), ImageType.GRAY);

                CellTextSource source = ocr;
                boolean hasText = pageHasText(doc, i) && doc.getPage(i).getRotation() == 0;
                if (hasText) source = new TextLayerCellTextSource(doc, i, props.getRenderDpi());
                if (hasText) textPages++; else ocrPages++;

                PdfTableReader.PageResult r = new PdfTableReader(grid, source).read(i + 1, img);
                all.addAll(r.bands());
                if (i == 0 && r.firstRuleY() > 200)       // agreement details sit above the first table rule
                    header = source.read(r.gray(), new Rect(0, 150, r.gray().getWidth(), r.firstRuleY()), TextKind.RAW);
            }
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
