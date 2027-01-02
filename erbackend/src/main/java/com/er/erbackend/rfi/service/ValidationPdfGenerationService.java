package com.er.erbackend.rfi.service;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.IOException;
import java.math.BigDecimal;
import java.nio.charset.Charset;
import java.nio.charset.CharsetEncoder;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.text.ParseException;
import java.text.SimpleDateFormat;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Date;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

import org.apache.pdfbox.Loader;
import org.apache.pdfbox.io.IOUtils;
import org.apache.pdfbox.multipdf.PDFMergerUtility;
import org.apache.pdfbox.multipdf.Splitter;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.common.PDRectangle;
import org.apache.pdfbox.pdmodel.font.PDFont;
import org.apache.pdfbox.pdmodel.font.PDType1Font;
import org.apache.pdfbox.pdmodel.font.Standard14Fonts;
import org.apache.pdfbox.pdmodel.graphics.image.PDImageXObject;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.er.erbackend.rfi.dto.DescriptionEnclosureDTO;
import com.er.erbackend.rfi.dto.MaterialInspectionDetailsDTO;
import com.er.erbackend.rfi.dto.MeasurementBoqDetailsDTO;
import com.er.erbackend.rfi.dto.MeasurementDTO;
import com.er.erbackend.rfi.dto.RfiAttachmentDTO;
import com.er.erbackend.rfi.dto.RfiDTO;
import com.er.erbackend.rfi.dto.RfiInspectionDetailDTO;
import com.er.erbackend.rfi.dto.RfiEnclosureChecklistDTO;
import com.er.erbackend.rfi.dto.RfiChecklistItemDTO;
import com.er.erbackend.rfi.dto.WorkInspectionDetailsDTO;
import com.er.erbackend.rfi.entity.RfiValidation;
import com.er.erbackend.rfi.entity.ValidationFileUploads;
import com.er.erbackend.rfi.entity.ValidationSiteImages;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class ValidationPdfGenerationService {

    // ============================================================
    // PAGE
    // ============================================================

    private static final float PAGE_WIDTH =
            PDRectangle.A4.getWidth();

    private static final float PAGE_HEIGHT =
            PDRectangle.A4.getHeight();

    private static final float PAGE_MARGIN = 30f;

    private static final float CONTENT_LEFT = 40f;

    private static final float CONTENT_RIGHT =
            PAGE_WIDTH - 40f;

    private static final float CONTENT_WIDTH =
            CONTENT_RIGHT - CONTENT_LEFT;

    private static final float BOTTOM_MARGIN = 45f;

    // ============================================================
    // STORAGE
    // ============================================================

    /**
     * Existing site image / attachment storage.
     */
    @Value("${rfi.inspection.images.upload-dir}")
    private String fileStoragePath;

    /**
     * IMPORTANT:
     *
     * Supporting document DB values contain ONLY filename.
     *
     * Example:
     * abc123.pdf
     *
     * Actual file:
     * ${user.home}/git/erpmis/Rfi-Storage/supporting-documents/abc123.pdf
     */
    @Value("${supporting.docs.upload-dir}")
    private String supportingDocsUploadDir;


    @Value("${rfi.attachments.upload-dir}")
    private String attachmentsUploadDir;

    // ============================================================
    // JSON
    // ============================================================

    private final ObjectMapper objectMapper;

    // ============================================================
    // MAIN
    // ============================================================

    /**
     * Rebuild the PDF during validation:
     *   1) first page from the existing frontend-generated inspection PDF,
     *   2) validation history,
     *   3) newly generated inspection continuation details,
     *   4) associated uploaded PDF documents.
     *
     * No dependency on NoRfiInspectionPdfService is used.
     */
    /**
     * The current validation, when supplied, is printed as the final row.
     */
    public void rebuildPdf(
            File existingInspectionPdf,
            RfiInspectionDetailDTO details,
            List<RfiValidation> validationHistory
    ) {
        rebuildPdf(existingInspectionPdf, details, validationHistory, null);
    }

    public void rebuildPdf(
            File existingInspectionPdf,
            RfiInspectionDetailDTO details,
            List<RfiValidation> validationHistory,
            RfiValidation currentValidation
    ) {
        if (existingInspectionPdf == null || !existingInspectionPdf.isFile()) {
            throw new IllegalArgumentException("Existing inspection PDF does not exist.");
        }
        if (details == null || details.getRfi() == null) {
            throw new IllegalArgumentException("RFI inspection details are missing.");
        }

        Path source = existingInspectionPdf.toPath().toAbsolutePath().normalize();
        Path firstPageFile = null;
        Path continuationFile = null;
        Path tempOutput = null;

        try {
            firstPageFile = Files.createTempFile(source.getParent(), "rfi-original-first-page-", ".pdf");
            continuationFile = Files.createTempFile(source.getParent(), "rfi-validation-continuation-", ".pdf");
            tempOutput = Files.createTempFile(source.getParent(), "rfi-validation-final-", ".pdf");

            // Extract only page 1 from the existing PDF. The rest is regenerated below.
            try (PDDocument original = Loader.loadPDF(source.toFile())) {
                if (original.getNumberOfPages() == 0) {
                    throw new IOException("Existing inspection PDF has no pages.");
                }
                List<PDDocument> splitPages = new Splitter().split(original);
                try {
                    splitPages.get(0).save(firstPageFile.toFile());
                } finally {
                    for (PDDocument pageDocument : splitPages) {
                        try { pageDocument.close(); } catch (IOException ignored) { }
                    }
                }
            }

            byte[] generatedContinuation = generatePdfForValidation(
                    details,
                    validationHistory == null ? List.of() : validationHistory,
                    currentValidation
            );
            if (generatedContinuation == null || generatedContinuation.length == 0) {
                throw new IOException("Generated validation continuation is empty.");
            }
            Files.write(continuationFile, generatedContinuation);

            PDFMergerUtility merger = new PDFMergerUtility();
            merger.setDestinationFileName(tempOutput.toString());
            merger.addSource(firstPageFile.toFile());
            merger.addSource(continuationFile.toFile());
            merger.mergeDocuments(IOUtils.createMemoryOnlyStreamCache());

            try (PDDocument verify = Loader.loadPDF(tempOutput.toFile())) {
                if (verify.getNumberOfPages() < 2) {
                    throw new IOException("Final validation PDF must contain the original first page and generated continuation.");
                }
            }

            try {
                Files.move(tempOutput, source, StandardCopyOption.REPLACE_EXISTING, StandardCopyOption.ATOMIC_MOVE);
            } catch (IOException atomicMoveUnsupported) {
                Files.move(tempOutput, source, StandardCopyOption.REPLACE_EXISTING);
            }
            tempOutput = null;
        } catch (Exception ex) {
            throw new IllegalStateException("Could not rebuild the validation PDF.", ex);
        } finally {
            deleteQuietly(firstPageFile);
            deleteQuietly(continuationFile);
            deleteQuietly(tempOutput);
        }
    }

    private void deleteQuietly(Path path) {
        if (path != null) {
            try { Files.deleteIfExists(path); } catch (IOException ignored) { }
        }
    }

    public byte[] generatePdf(
            RfiInspectionDetailDTO details
    ) throws IOException {
        return generatePdfInternal(details, List.of(), false, null);
    }

    public byte[] generatePdfForValidation(
            RfiInspectionDetailDTO details,
            List<RfiValidation> validationHistory
    ) throws IOException {
        return generatePdfForValidation(details, validationHistory, null);
    }

    /**
     * Generates only the pages after the existing signed first page.
     * Pass the active validation separately to guarantee it is the last table row.
     */
    public byte[] generatePdfForValidation(
            RfiInspectionDetailDTO details,
            List<RfiValidation> validationHistory,
            RfiValidation currentValidation
    ) throws IOException {
        return generatePdfInternal(
                details,
                validationHistory == null ? List.of() : validationHistory,
                true,
                currentValidation
        );
    }

    private byte[] generatePdfInternal(
            RfiInspectionDetailDTO details,
            List<RfiValidation> validationHistory,
            boolean continuationOnly,
            RfiValidation currentValidation
    ) throws IOException {

        if (details == null) {
            throw new IOException("RFI inspection details are null");
        }

        if (details.getRfi() == null) {
            throw new IOException("RFI data is null");
        }

        if (details.getMeasurements() == null) {
            throw new IOException("Measurement record is mandatory");
        }

        try (PDDocument document = new PDDocument()) {

            PDPage firstPage = new PDPage(PDRectangle.A4);
            document.addPage(firstPage);

            PdfContext ctx = new PdfContext(document, firstPage);
            drawPageBorder(ctx);

            if (continuationOnly) {
                // The original first page is supplied by existingInspectionPdf.
                // This generated PDF starts with validation history, then renders
                // the inspection details that follow the cover page.
                ctx.y = 60f;

                // Validation table follows the original signed first page.
                drawValidationHistory(ctx, validationHistory, currentValidation);

                // Continue naturally on the same page after validation history.
                // The signed first page is already preserved separately; never
                // regenerate Part I, Part II, or the signature placeholders.
                drawMaterialTestNames(ctx, details);
                drawEnclosureList(ctx, details);
                drawContractorDescription(ctx, details);
                drawClientDescription(ctx, details);
                drawCategoryDetails(ctx, details);
                drawEarthworkBlanketingDetails(ctx, details);
                drawMeasurement(ctx, details);
                drawBoqDetails(ctx, details);
                drawChecklistTablesFromDetails(ctx, details);
                drawImages(ctx, details, true);
                drawImages(ctx, details, false);
            } else {
                // Existing behaviour for callers that need a complete standalone PDF.
                drawHeader(ctx);
                drawMainInformation(ctx, details);
                drawPartOne(ctx, details);
                drawPartTwo(ctx, details);
                drawClientDescription(ctx, details);
                drawCategoryDetails(ctx, details);
                drawMeasurement(ctx, details);
                drawBoqDetails(ctx, details);
                drawImages(ctx, details, true);
                drawImages(ctx, details, false);
            }

            ByteArrayOutputStream mainOutput = new ByteArrayOutputStream();
            document.save(mainOutput);
            byte[] mainPdf = mainOutput.toByteArray();

            if (mainPdf.length == 0) {
                throw new IOException("Generated main PDF is empty");
            }

            // Put each validation's supporting PDFs right after its own page(s).
            if (!ctx.validationInserts.isEmpty()) {
                mainPdf = insertValidationPdfs(mainPdf, ctx.validationInserts);
            }

            // Validation rebuild includes every document type in frontend order.
            return mergeExternalPdfs(mainPdf, details, continuationOnly);
        }
    }

    // ============================================================
    // MATERIAL TEST NAMES (printed before Enclosures, like pdfUtils)
    // ============================================================

    private void drawMaterialTestNames(
            PdfContext ctx,
            RfiInspectionDetailDTO details
    ) throws IOException {

        RfiDTO rfi = details.getRfi();

        if (!"MATERIAL".equalsIgnoreCase(safe(rfi.getRfiCategory()))) {
            return;
        }

        String testNames = findFirstText(
                objectMapper.valueToTree(rfi), "materialTestNames");

        if (isBlankValue(testNames)) {
            return;
        }

        PDFont bold = new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD);
        PDFont normal = new PDType1Font(Standard14Fonts.FontName.HELVETICA);

        ensureSpace(ctx, 45);
        drawText(ctx, "Test Names:", CONTENT_LEFT, ctx.y, bold, 10);
        ctx.y += 14;

        // Keep the line breaks of the stored value
        for (String line : testNames.split("\\R")) {
            ctx.y = drawWrappedText(
                    ctx, line, CONTENT_LEFT, CONTENT_WIDTH,
                    normal, 9, ctx.y, 12);
        }

        ctx.y += 10;
    }

    // ============================================================
    // ENCLOSURE LIST (available enclosure metadata from the DTO)
    // ============================================================

    private void drawEnclosureList(
            PdfContext ctx,
            RfiInspectionDetailDTO details
    ) throws IOException {

        List<DescriptionEnclosureDTO> source = details.getEnclosures();
        if (source == null || source.isEmpty()) {
            return;
        }

        // pdfUtils shows a checked checkbox and the enclosure label only.
        // Do not print uploaded filenames here; the actual PDFs are appended
        // later in the same order as the frontend merge utility.
        List<String> labels = new ArrayList<>();
        Set<String> seen = new HashSet<>();

        for (DescriptionEnclosureDTO enclosure : source) {
            if (enclosure == null) {
                continue;
            }

            String description = safe(enclosure.getRfiDescription());
            String name = safe(enclosure.getEncloserName());

            String label;
            if (!description.isBlank() && !name.isBlank()) {
                label = description + " / " + name;
            } else if (!description.isBlank()) {
                label = description;
            } else if (!name.isBlank()) {
                label = name;
            } else {
                continue;
            }

            String key = label.trim().toLowerCase(Locale.ROOT);
            if (seen.add(key)) {
                labels.add(label);
            }
        }

        if (labels.isEmpty()) {
            return;
        }

        PDFont bold = new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD);
        PDFont normal = new PDType1Font(Standard14Fonts.FontName.HELVETICA);

        ensureSpace(ctx, 45);
        drawText(ctx, "Enclosures:", CONTENT_LEFT, ctx.y, bold, 11);
        ctx.y += 20;

        final float startX = 60f;
        final float columnWidth = 165f;
        final float rowHeight = 22f;
        final int columns = 3;

        for (int row = 0; row < (int) Math.ceil(labels.size() / (double) columns); row++) {
            ensureSpace(ctx, rowHeight + 8);
            float rowY = ctx.y;

            for (int col = 0; col < columns; col++) {
                int i = row * columns + col;
                if (i >= labels.size()) {
                    break;
                }

                float x = startX + col * columnWidth;
                float checkboxY = rowY - 8;

                drawCheckbox(ctx, x, checkboxY);
                drawTick(ctx, x, checkboxY);

                List<String> lines = wrapText(
                        (i + 1) + ") " + labels.get(i),
                        normal,
                        8.5f,
                        columnWidth - 20
                );
                // Keep the checkbox grid compact like the frontend version.
                // Two lines are enough for the normal enclosure labels.
                if (lines.size() > 2) {
                    lines = lines.subList(0, 2);
                }
                drawLines(ctx, lines, x + 14, rowY - 1.5f, normal, 8.5f, 10f);
            }

            ctx.y = rowY + rowHeight;
        }

        ctx.y += 10;
    }

    // ============================================================
    // CHECKLIST TABLES
    // ============================================================

    /**
     * Renders checklist rows if the inspection-details DTO contains them under
     * a "checklist" or "checklistRows" array. The current DTO must be populated
     * with persisted checklist rows for these tables to appear.
     */
    private void drawChecklistTablesFromDetails(
            PdfContext ctx,
            RfiInspectionDetailDTO details
    ) throws IOException {

        List<RfiEnclosureChecklistDTO> groups = details.getEnclosureChecklists();
        if (groups == null || groups.isEmpty()) {
            return;
        }

        PDFont titleFont = new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD);
        boolean headingPrinted = false;
        int enclosureCounter = 1;

        for (RfiEnclosureChecklistDTO group : groups) {
            if (group == null || group.getChecklist() == null || group.getChecklist().isEmpty()) {
                continue;
            }

            List<String[]> rows = new ArrayList<>();
            int fallbackId = 1;

            for (RfiChecklistItemDTO item : group.getChecklist()) {
                if (item == null) {
                    continue;
                }

                boolean hasAnyValue =
                        !safe(item.getDescription()).isBlank()
                        || !safe(item.getContractorStatus()).isBlank()
                        || !safe(item.getEngineerStatus()).isBlank()
                        || !safe(item.getContractorRemark()).isBlank()
                        || !safe(item.getAeRemark()).isBlank();

                // Keep the row whenever its checklist description exists,
                // even if statuses and remarks have not been entered yet.
                if (!hasAnyValue) {
                    continue;
                }

                // Restart checklist numbering for every enclosure table.
                String rowId = Integer.toString(fallbackId);

                rows.add(new String[] {
                        rowId,
                        safe(item.getDescription()),
                        safe(item.getContractorStatus()),
                        safe(item.getEngineerStatus()),
                        safe(item.getContractorRemark()),
                        safe(item.getAeRemark())
                });
                fallbackId++;
            }

            if (rows.isEmpty()) {
                continue;
            }

            ensureSpace(ctx, 65);

            if (!headingPrinted) {
                drawText(
                        ctx,
                        "Enclosures: (RFI Description / Enclosure)",
                        CONTENT_LEFT,
                        ctx.y,
                        titleFont,
                        11
                );
                ctx.y += 20;
                headingPrinted = true;
            }

            String description = safe(group.getRfiDescription());
            String enclosure = safe(group.getEnclosure());
            String heading = "Enclosure " + enclosureCounter + ": "
                    + (description.isBlank() ? "" : description)
                    + (description.isBlank() || enclosure.isBlank() ? "" : " / ")
                    + (enclosure.isBlank() ? "" : enclosure);

            drawText(ctx, heading, CONTENT_LEFT, ctx.y, titleFont, 10);
            enclosureCounter++;
            ctx.y += 15;

            ctx.y = drawTable(
                    ctx,
                    new String[] {
                            "ID",
                            "Description",
                            "Contractor Status",
                            "Engineer Status",
                            "Contractor Remark",
                            "Engineer Remark"
                    },
                    rows,
                    new float[] {28f, 150f, 75f, 75f, 90f, 90f}
            );

            ctx.y += 20;
        }
    }

    private String firstText(JsonNode node, String... names) {
        for (String name : names) {
            JsonNode value = node.get(name);
            if (value != null && !value.isNull()) {
                String text = value.asText("").trim();
                if (!text.isEmpty()) {
                    return text;
                }
            }
        }
        return "-";
    }

    // ============================================================
    // COMPLETED VALIDATION HISTORY
    // ============================================================

    private void drawValidationHistory(
            PdfContext ctx,
            List<RfiValidation> validationHistory,
            RfiValidation currentValidation
    ) throws IOException {

        PDFont bold = new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD);
        drawText(ctx, "Validation Details", CONTENT_LEFT, ctx.y, bold, 12);
        ctx.y += 18;

        // Every validation row of the RFI is printed (not only completed ones).
        List<RfiValidation> rowsToPrint = new ArrayList<>();
        if (validationHistory != null) {
            for (RfiValidation item : validationHistory) {
                if (item != null && !sameValidation(item, currentValidation)) {
                    rowsToPrint.add(item);
                }
            }
        }

        rowsToPrint.sort((a, b) -> {
            LocalDateTime ad = validationDate(a);
            LocalDateTime bd = validationDate(b);
            if (ad == null && bd == null) return 0;
            if (ad == null) return -1;
            if (bd == null) return 1;
            return ad.compareTo(bd);
        });

        // Always put the validation currently being processed at the end.
        if (currentValidation != null) {
            rowsToPrint.add(currentValidation);
        }

        String[] headers = new String[] {
                "Validatation Type", "Validator Name", "Status",
                "Validated On", "Remarks | Comments"
        };
        float[] widths = new float[] {95f, 105f, 75f, 95f, 145f};

        if (rowsToPrint.isEmpty()) {
            List<String[]> emptyRows = new ArrayList<>();
            emptyRows.add(new String[] {"-", "-", "No validation yet", "-", "-"});
            ctx.y = drawTable(ctx, headers, emptyRows, widths);
            ctx.y += 12;
            return;
        }

        DateTimeFormatter formatter = DateTimeFormatter.ofPattern("dd-MM-yyyy HH:mm");
        int total = rowsToPrint.size();
        boolean needNewPage = false;

        for (int i = 0; i < total; i++) {

            RfiValidation item = rowsToPrint.get(i);

            // A previous validation had PDFs that are merged right after its
            // page, so this validation has to start on a fresh page.
            if (needNewPage) {
                newPage(ctx);
                needNewPage = false;
            } else {
                ensureSpace(ctx, 90);
            }

            // ----- 1) validation details row -----
            drawText(ctx, "Validation " + (i + 1) + " of " + total,
                    CONTENT_LEFT, ctx.y, bold, 10);
            ctx.y += 14;

            List<String[]> oneRow = new ArrayList<>();
            oneRow.add(buildValidationRow(item, formatter));
            ctx.y = drawTable(ctx, headers, oneRow, widths);
            ctx.y += 8;

            // ----- 2) site images of this validation -----
            List<ValidationSiteImages> siteImages =
                    item.getValidationSiteImages() == null
                            ? List.of() : item.getValidationSiteImages();

            if (!siteImages.isEmpty()) {
                drawValidationNote(ctx, "Site Images (" + siteImages.size() + "):", true, 10);

                int n = 0;
                for (ValidationSiteImages img : siteImages) {
                    n++;
                    String name = firstNonBlank(
                            img.getOriginalFileName(),
                            img.getImageFileName(),
                            "Site Image");
                    String caption = n + ". " + name;

                    Path imagePath = resolveValidationUpload(img.getImageFileName(), true);

                    if (imagePath == null || !drawValidationImage(ctx, imagePath, caption)) {
                        drawValidationNote(ctx, caption + " - (unable to load image)", false, 8);
                    }
                }
            }

            // ----- 3) supporting files of this validation -----
            List<ValidationFileUploads> files =
                    item.getValidationFileUploads() == null
                            ? List.of() : item.getValidationFileUploads();

            List<Path> pdfPaths = new ArrayList<>();

            if (!files.isEmpty()) {
                ctx.y += 4;
                drawValidationNote(ctx, "Supporting Files (" + files.size() + "):", true, 10);

                int n = 0;
                for (ValidationFileUploads file : files) {
                    n++;
                    String name = firstNonBlank(
                            file.getOriginalFileName(),
                            file.getFileName(),
                            "Supporting File");
                    String label = n + ". " + name
                            + (isBlankValue(safe(file.getDescription()))
                                    ? "" : " - " + safe(file.getDescription()));

                    Path filePath = resolveValidationUpload(file.getFileName(), false);

                    if (filePath == null) {
                        drawValidationNote(ctx, label + " - (file not found)", false, 8);
                        continue;
                    }

                    String lower = filePath.getFileName().toString().toLowerCase(Locale.ROOT);

                    if (lower.endsWith(".pdf")) {
                        if (isReadablePdf(filePath)) {
                            pdfPaths.add(filePath);
                            drawValidationNote(ctx, label + " (PDF attached on the following pages)", false, 8);
                        } else {
                            drawValidationNote(ctx, label + " - (unable to attach PDF)", false, 8);
                        }
                    } else if (isEmbeddableImage(lower)) {
                        if (!drawValidationImage(ctx, filePath, label)) {
                            drawValidationNote(ctx, label + " - (unable to load image)", false, 8);
                        }
                    } else {
                        drawValidationNote(ctx, label + " - (file type cannot be embedded)", false, 8);
                    }
                }
            }

            // ----- 4) end of this validation -----
            String endText = "*** End of Validation " + (i + 1) + " of " + total + " ***";

            if (!pdfPaths.isEmpty()) {
                // The PDFs are merged right after this page. The end marker is
                // stamped on the last page of those PDFs (insertValidationPdfs).
                ctx.validationInserts.add(new ValidationPdfInsert(
                        ctx.document.getNumberOfPages(), pdfPaths, endText));
                needNewPage = true;
            } else {
                ensureSpace(ctx, 34);
                ctx.y += 4;

                try (PDPageContentStream cs = contentStream(ctx)) {
                    cs.setStrokingColor(Color.GRAY);
                    cs.setLineWidth(0.5f);
                    cs.moveTo(CONTENT_LEFT, PAGE_HEIGHT - ctx.y);
                    cs.lineTo(CONTENT_RIGHT, PAGE_HEIGHT - ctx.y);
                    cs.stroke();
                }

                ctx.y += 14;
                float endWidth = textWidth(bold, 9, endText);
                drawText(ctx, endText, (PAGE_WIDTH - endWidth) / 2f, ctx.y, bold, 9);
                ctx.y += 18;
            }
        }

        // The last validation had PDFs: the inspection details that follow must
        // not share its page, otherwise the PDFs would be merged in front of them.
        if (needNewPage) {
            newPage(ctx);
        } else {
            ctx.y += 4;
        }
    }

    private String[] buildValidationRow(
            RfiValidation item,
            DateTimeFormatter formatter
    ) {
        String validator = safe(item.getValidatedByUserName());
        if (validator.isBlank() || "-".equals(validator)) {
            validator = safe(item.getSentToUserName());
        }
        if (validator.isBlank() || "-".equals(validator)) {
            validator = item.getValidationAuthority() == null
                    ? "-" : item.getValidationAuthority().name();
        }

        String status = item.getEnumValidation() == null
                ? "Pending" : item.getEnumValidation().name();

        if (status.equalsIgnoreCase("APPROVED")
                || status.equalsIgnoreCase("ACCEPTED")) {
            status = "Approved";
        } else if (status.equalsIgnoreCase("REJECTED")) {
            status = "Rejected";
        } else if (status.equalsIgnoreCase("RETURNED_FOR_CLARIFICATION")) {
            status = "Returned for Clarification";
        } else {
            status = status.replace('_', ' ');
        }

        LocalDateTime date = item.getValidatedOn() != null
                ? item.getValidatedOn() : item.getSentForValidationAt();
        String dateText = date == null ? "-" : date.format(formatter);

        String remarks = safe(item.getRemarks());
        String comment = safe(item.getComment());
        String comments;
        if (!isBlankValue(remarks) && !isBlankValue(comment)) {
            comments = remarks + " | " + comment;
        } else if (!isBlankValue(comment)) {
            comments = comment;
        } else {
            comments = remarks;
        }

        return new String[] {
                dashIfBlank(safe(item.getValidationType())),
                dashIfBlank(validator),
                dashIfBlank(status),
                dashIfBlank(dateText),
                dashIfBlank(comments)
        };
    }

    // ------------------------------------------------------------
    // Validation attachment helpers
    // ------------------------------------------------------------

    private String firstNonBlank(String... values) {
        for (String value : values) {
            if (value != null && !value.isBlank()) {
                return value.trim();
            }
        }
        return "";
    }

    private boolean isEmbeddableImage(String lowerCaseName) {
        return lowerCaseName.endsWith(".png")
                || lowerCaseName.endsWith(".jpg")
                || lowerCaseName.endsWith(".jpeg")
                || lowerCaseName.endsWith(".gif")
                || lowerCaseName.endsWith(".bmp")
                || lowerCaseName.endsWith(".tif")
                || lowerCaseName.endsWith(".tiff");
    }

    private boolean isReadablePdf(Path path) {
        try (PDDocument ignored = Loader.loadPDF(path.toFile())) {
            return true;
        } catch (Exception ex) {
            System.err.println("Validation PDF is not readable: " + path + " : " + ex.getMessage());
            return false;
        }
    }

    /**
     * Finds a validation site image / supporting file by its stored file name.
     *
     * Validation site images are saved in rfi.inspection.images.upload-dir and
     * validation supporting files in rfi.attachments.upload-dir (same folders
     * RfiValidationServiceImpl writes to and serves from).
     */
    private Path resolveValidationUpload(String storedName, boolean image) {

        if (storedName == null || storedName.isBlank()) {
            return null;
        }

        String clean = storedName.trim();

        Path fileOnly = Path.of(clean).getFileName();
        if (fileOnly == null) {
            return null;
        }

        String folder = image ? fileStoragePath : attachmentsUploadDir;

        if (folder == null || folder.isBlank()) {
            return null;
        }

        Path directory = Path.of(folder).toAbsolutePath().normalize();
        Path candidate = directory.resolve(fileOnly.toString()).normalize();

        if (candidate.startsWith(directory) && Files.isRegularFile(candidate)) {
            return candidate;
        }

        System.err.println("Validation upload not found: " + candidate);
        return null;
    }

    private void drawValidationNote(
            PdfContext ctx,
            String text,
            boolean boldFont,
            float fontSize
    ) throws IOException {

        PDFont font = new PDType1Font(
                boldFont
                        ? Standard14Fonts.FontName.HELVETICA_BOLD
                        : Standard14Fonts.FontName.HELVETICA);

        ensureSpace(ctx, fontSize + 8);

        ctx.y = drawWrappedText(
                ctx,
                text,
                CONTENT_LEFT,
                CONTENT_WIDTH,
                font,
                fontSize,
                ctx.y + fontSize,
                fontSize + 3
        );

        ctx.y += 3;
    }

    /**
     * Draws one image (caption above it) scaled to fit, keeping its aspect ratio.
     * Returns false when the image cannot be read, without drawing anything.
     */
    private boolean drawValidationImage(
            PdfContext ctx,
            Path imagePath,
            String caption
    ) throws IOException {

        PDImageXObject image;

        try {
            image = PDImageXObject.createFromByteArray(
                    ctx.document,
                    Files.readAllBytes(imagePath),
                    imagePath.getFileName().toString());
        } catch (Exception ex) {
            System.err.println("Unable to add validation image: " + imagePath + " : " + ex.getMessage());
            return false;
        }

        final float maxWidth = 240f;
        final float maxHeight = 150f;

        float scale = Math.min(
                maxWidth / image.getWidth(),
                maxHeight / image.getHeight());

        float width = image.getWidth() * scale;
        float height = image.getHeight() * scale;

        ensureSpace(ctx, height + 28);
        drawValidationNote(ctx, caption, false, 8);
        ensureSpace(ctx, height + 8);

        try (PDPageContentStream cs = contentStream(ctx)) {
            cs.drawImage(
                    image,
                    CONTENT_LEFT + 4,
                    PAGE_HEIGHT - ctx.y - height,
                    width,
                    height);
        }

        ctx.y += height + 10;
        return true;
    }

    /**
     * Inserts each validation's supporting PDFs right after the page on which
     * that validation ended, and stamps the validation end marker on the last
     * page of those PDFs.
     */
    private byte[] insertValidationPdfs(
            byte[] mainPdf,
            List<ValidationPdfInsert> inserts
    ) throws IOException {

        Map<Integer, List<ValidationPdfInsert>> byPage = new HashMap<>();
        for (ValidationPdfInsert insert : inserts) {
            byPage.computeIfAbsent(insert.afterPage, k -> new ArrayList<>()).add(insert);
        }

        List<PDDocument> openDocuments = new ArrayList<>();

        try (PDDocument source = Loader.loadPDF(mainPdf);
             PDDocument target = new PDDocument()) {

            PDFont stampFont = new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD);

            for (int i = 0; i < source.getNumberOfPages(); i++) {

                target.importPage(source.getPage(i));

                List<ValidationPdfInsert> group = byPage.get(i + 1);
                if (group == null) {
                    continue;
                }

                for (ValidationPdfInsert insert : group) {

                    PDPage lastPage = null;

                    for (Path pdfPath : insert.pdfPaths) {
                        try {
                            PDDocument external = Loader.loadPDF(pdfPath.toFile());
                            openDocuments.add(external);

                            for (PDPage page : external.getPages()) {
                                lastPage = target.importPage(page);
                            }
                        } catch (Exception ex) {
                            System.err.println("Unable to merge validation PDF: "
                                    + pdfPath + " : " + ex.getMessage());
                        }
                    }

                    PDPage stampPage = lastPage != null
                            ? lastPage
                            : target.getPage(target.getNumberOfPages() - 1);

                    stampEndText(target, stampPage, stampFont, insert.endText);
                }
            }

            ByteArrayOutputStream out = new ByteArrayOutputStream();
            target.save(out);
            return out.toByteArray();

        } finally {
            for (PDDocument document : openDocuments) {
                try { document.close(); } catch (IOException ignored) { }
            }
        }
    }

    private void stampEndText(
            PDDocument document,
            PDPage page,
            PDFont font,
            String text
    ) throws IOException {

        PDRectangle box = page.getMediaBox();
        float fontSize = 9f;
        float width = font.getStringWidth(text) / 1000f * fontSize;

        try (PDPageContentStream cs = new PDPageContentStream(
                document,
                page,
                PDPageContentStream.AppendMode.APPEND,
                true,
                true)) {

            cs.beginText();
            cs.setFont(font, fontSize);
            cs.setNonStrokingColor(Color.DARK_GRAY);
            cs.newLineAtOffset(
                    box.getLowerLeftX() + Math.max((box.getWidth() - width) / 2f, 10f),
                    box.getLowerLeftY() + 14f);
            cs.showText(text);
            cs.endText();
        }
    }

    private boolean sameValidation(RfiValidation left, RfiValidation right) {
        if (left == null || right == null) {
            return false;
        }
        if (left == right) {
            return true;
        }
        return left.getId() != null && left.getId().equals(right.getId());
    }

    private LocalDateTime validationDate(RfiValidation validation) {
        if (validation == null) return null;
        return validation.getValidatedOn() != null
                ? validation.getValidatedOn()
                : validation.getSentForValidationAt();
    }

    private boolean isBlankValue(String value) {
        return value == null || value.isBlank() || "-".equals(value);
    }

    private String dashIfBlank(String value) {
        return value == null || value.isBlank() ? "-" : value;
    }

    /**
     * Print the contractor's inspection description before the client's description.
     * Property names vary between DTO revisions, so resolve known aliases from the DTO
     * without adding compile-time dependencies on a particular getter.
     */
    private void drawContractorDescription(
            PdfContext ctx,
            RfiInspectionDetailDTO details
    ) throws IOException {
        JsonNode root = objectMapper.valueToTree(details);
        String description = findFirstText(
                root,
                "inspDescriptionCon",
                "contractorInspectionDescription",
                "conDescriptionEnclosure",
                "contractorDescription"
        );

        PDFont bold = new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD);
        PDFont normal = new PDType1Font(Standard14Fonts.FontName.HELVETICA);
        ensureSpace(ctx, 45);
        drawText(ctx, "Inspection Description (Contractor):",
                CONTENT_LEFT, ctx.y, bold, 10);
        ctx.y += 14;
        ctx.y = drawWrappedText(
                ctx, normalizeText(description), CONTENT_LEFT, CONTENT_WIDTH,
                normal, 9, ctx.y, 12
        );
        ctx.y += 15;
    }

    private String findFirstText(JsonNode node, String... names) {
        if (node == null || node.isNull()) return "-";

        if (node.isObject()) {
            for (String name : names) {
                JsonNode value = node.get(name);
                if (value != null && !value.isNull()) {
                    String text = value.asText("").trim();
                    if (!text.isEmpty() && !"null".equalsIgnoreCase(text)) return text;
                }
            }
            var fields = node.fields();
            while (fields.hasNext()) {
                String found = findFirstText(fields.next().getValue(), names);
                if (!isBlankValue(found)) return found;
            }
        } else if (node.isArray()) {
            for (JsonNode child : node) {
                String found = findFirstText(child, names);
                if (!isBlankValue(found)) return found;
            }
        }
        return "-";
    }

    private void drawHeader(
            PdfContext ctx
    ) throws IOException {

        // --------------------------------------------------------
        // Border
        // --------------------------------------------------------

        drawPageBorder(ctx);


     // --------------------------------------------------------
     // SWR LOGO
     // --------------------------------------------------------

     try {

         ClassPathResource logoResource =
                 new ClassPathResource(
                         "static/static/media/swr-logo.png"
                 );

         if (logoResource.exists()) {

             PDImageXObject logo =
                     PDImageXObject.createFromByteArray(
                             ctx.document,
                             logoResource.getInputStream().readAllBytes(),
                             "swr-logo"
                     );

             try (
                     PDPageContentStream cs =
                             contentStream(ctx)
             ) {

                 cs.drawImage(
                         logo,
                         35,
                         PAGE_HEIGHT - 90,
                         60,
                         60
                 );
             }
         }

     } catch (Exception e) {

         System.err.println(
                 "Unable to load SWR logo: "
                         + e.getMessage()
         );
     }

        // --------------------------------------------------------
        // TITLE
        // --------------------------------------------------------

        try (
                PDPageContentStream cs =
                        contentStream(ctx)
        ) {

            writeCentered(
                    cs,
                    "Eastern Railway",
                    new PDType1Font(
                            Standard14Fonts.FontName.HELVETICA_BOLD
                    ),
                    16,
                    PAGE_WIDTH / 2,
                    PAGE_HEIGHT - 55
            );

            writeCentered(
                    cs,
                    "(Ministry of Railways, Government of India)",
                    new PDType1Font(
                            Standard14Fonts.FontName.HELVETICA
                    ),
                    10,
                    PAGE_WIDTH / 2,
                    PAGE_HEIGHT - 70
            );
        }

        ctx.y = 90f;
    }

 // ============================================================
 // MAIN INFORMATION
 // ============================================================

 private void drawMainInformation(
         PdfContext ctx,
         RfiInspectionDetailDTO details
 ) throws IOException {

     RfiDTO rfi =
             details.getRfi();

     String contract =
             safe(
                     rfi.getContract()
             );

     String contractor =
             safe(
                     rfi.getContractorName()
             );

     PDFont boldFont =
             new PDType1Font(
                     Standard14Fonts.FontName.HELVETICA_BOLD
             );

     PDFont normalFont =
             new PDType1Font(
                     Standard14Fonts.FontName.HELVETICA
             );

     // ========================================================
     // BOX DIMENSIONS
     // ========================================================

     /*
      * Page border uses PAGE_MARGIN.
      *
      * Therefore the yellow/white boxes should start and end
      * exactly on the page border, NOT at x = 0.
      *
      * A4:
      *
      * left  = 30
      * right = PAGE_WIDTH - 30
      */

     float boxLeft =
             PAGE_MARGIN;

     float boxWidth =
             PAGE_WIDTH
                     - (PAGE_MARGIN * 2);

     // ========================================================
     // CONTRACT
     // ========================================================

     String contractText =
             "Contract :- " + contract;

     List<String> contractLines =
             wrapText(
                     contractText,
                     boldFont,
                     11,
                     boxWidth - 20
             );

     float contractLineHeight =
             14f;

     float contractHeight =
             Math.max(
                     30f,
                     contractLines.size()
                             * contractLineHeight
                             + 10f
             );

     ensureSpace(
             ctx,
             contractHeight
                     + 20
                     + 29
                     + 20
     );

     // --------------------------------------------------------
     // CONTRACT BOX
     // --------------------------------------------------------

     drawFilledBox(
             ctx,
             boxLeft,
             ctx.y,
             boxWidth,
             contractHeight,
             Color.YELLOW
     );

     drawLines(
             ctx,
             contractLines,
             boxLeft + 10,
             ctx.y + 15,
             boldFont,
             11,
             contractLineHeight
     );

     ctx.y += contractHeight;

     // ========================================================
     // ENGINEER
     // ========================================================

     float engineerHeight =
             20f;

     // --------------------------------------------------------
     // ENGINEER BOX
     // --------------------------------------------------------

     drawFilledBox(
             ctx,
             boxLeft,
             ctx.y,
             boxWidth,
             engineerHeight,
             Color.WHITE
     );

     drawText(
             ctx,
             "Engineer :- Eastern Railway",
             boxLeft + 10,
             ctx.y + 14,
             normalFont,
             11
     );

     ctx.y += engineerHeight;

     // ========================================================
     // CONTRACTOR
     // ========================================================

     String contractorText =
             "Contractor :- " + contractor;

     List<String> contractorLines =
             wrapText(
                     contractorText,
                     boldFont,
                     11,
                     boxWidth - 20
             );

     float contractorHeight =
             Math.max(
                     29f,
                     contractorLines.size()
                             * contractLineHeight
                             + 10f
             );

     ensureSpace(
             ctx,
             contractorHeight + 25
     );

     // --------------------------------------------------------
     // CONTRACTOR BOX
     // --------------------------------------------------------

     drawFilledBox(
             ctx,
             boxLeft,
             ctx.y,
             boxWidth,
             contractorHeight,
             Color.YELLOW
     );

     drawLines(
             ctx,
             contractorLines,
             boxLeft + 10,
             ctx.y + 18,
             boldFont,
             11,
             contractLineHeight
     );

     ctx.y += contractorHeight + 15;
 }

    // ============================================================
    // PART I
    // ============================================================

    private void drawPartOne(
            PdfContext ctx,
            RfiInspectionDetailDTO details
    ) throws IOException {

        RfiDTO rfi =
                details.getRfi();

        PDFont bold12 =
                new PDType1Font(
                        Standard14Fonts.FontName.HELVETICA_BOLD
                );

        PDFont bold10 =
                new PDType1Font(
                        Standard14Fonts.FontName.HELVETICA_BOLD
                );

        PDFont normal10 =
                new PDType1Font(
                        Standard14Fonts.FontName.HELVETICA
                );

     // ========================================================
     // PART I
     // ========================================================

     ensureSpace(
             ctx,
             120
     );

     drawText(
             ctx,
             "Part - I :",
             CONTENT_LEFT,
             ctx.y,
             bold12,
             12
     );

     float rowY =
             ctx.y;

     drawText(
             ctx,
             "RFI.No : "
                     + safe(rfi.getRfi_Id()),
             300,
             rowY,
             bold10,
             10
     );

     drawText(
             ctx,
             "Name of Contractor's Representative :",
             CONTENT_LEFT,
             rowY + 20,
             normal10,
             10
     );

        drawText(
                ctx,
                safe(
                        rfi.getNameOfRepresentative()
                ),
                212,
                rowY + 20,
                normal10,
                10
        );

        drawText(
                ctx,
                "Contractor Submitted On:",
                350,
                rowY + 20,
                normal10,
                10
        );

        drawText(
                ctx,
                safe(
                        rfi.getDateOfSubmission()
                ),
                465,
                rowY + 20,
                normal10,
                10
        );

        drawText(
                ctx,
                "RFI Raised On:",
                CONTENT_LEFT,
                rowY + 40,
                normal10,
                10
        );

        drawText(
                ctx,
                formatDate(
                        safe(rfi.getCreatedAt())
                ),
                130,
                rowY + 40,
                normal10,
                10
        );

        drawText(
                ctx,
                "Engineer Submitted On:",
                350,
                rowY + 40,
                normal10,
                10
        );

        String currentTimestamp =
                LocalDateTime.now().format(
                        DateTimeFormatter.ofPattern(
                                "dd-MM-yyyy HH:mm"
                        )
                );

        drawText(
                ctx,
                rfi.getDateOfInspection(),
                465,
                rowY + 40,
                normal10,
                10
        );

        ctx.y =
                rowY + 65;

        // ========================================================
        // INSPECTION DETAILS LABEL
        // ========================================================

        String category =
                safe(
                        rfi.getRfiCategory()
                );

        String label =
                buildInspectionDetailsLabel(
                        rfi
                );

        drawText(
                ctx,
                label,
                CONTENT_LEFT,
                ctx.y,
                bold10,
                10
        );

        ctx.y += 15;

        // ========================================================
        // INSPECTION DETAILS TEXT
        // ========================================================

        String inspectionDetails =
                buildInspectionDetails(
                        rfi
                );

        ctx.y =
                drawWrappedText(
                        ctx,
                        inspectionDetails,
                        CONTENT_LEFT,
                        500,
                        normal10,
                        10,
                        ctx.y,
                        14
                );

        ctx.y += 12;

        // ========================================================
        // RFI DESCRIPTION
        // ========================================================

        drawText(
                ctx,
                "RFI Description:",
                CONTENT_LEFT,
                ctx.y,
                bold10,
                10
        );

        ctx.y += 10;

        String rfiDescription =
                safe(
                        rfi.getDescription()
                );

        // Frontend uses 510 x 40.
        // Backend grows the height when the text needs more lines.

        List<String> descriptionLines =
                wrapText(
                        rfiDescription,
                        normal10,
                        10,
                        500
                );

        float descriptionLineHeight = 14f;

        float descriptionHeight =
                Math.max(
                        40f,
                        descriptionLines.size()
                                * descriptionLineHeight
                                + 12f
                );

        ensureSpace(
                ctx,
                descriptionHeight + 20
        );

        drawRectangle(
                ctx,
                CONTENT_LEFT,
                ctx.y,
                510,
                descriptionHeight
        );

        drawLines(
                ctx,
                descriptionLines,
                CONTENT_LEFT + 5,
                ctx.y + 15,
                normal10,
                10,
                descriptionLineHeight
        );

        ctx.y +=
                descriptionHeight + 20;
    }

    // ============================================================
    // PART II
    // ============================================================

    private void drawPartTwo(
            PdfContext ctx,
            RfiInspectionDetailDTO details
    ) throws IOException {

        RfiDTO rfi =
                details.getRfi();

        PDFont bold12 =
                new PDType1Font(
                        Standard14Fonts.FontName.HELVETICA_BOLD
                );

        PDFont bold11 =
                new PDType1Font(
                        Standard14Fonts.FontName.HELVETICA_BOLD
                );

        PDFont normal10 =
                new PDType1Font(
                        Standard14Fonts.FontName.HELVETICA
                );

        ensureSpace(
                ctx,
                170
        );

        drawText(
                ctx,
                "Part - II : Engineer's Remarks",
                CONTENT_LEFT,
                ctx.y,
                bold12,
                12
        );

        ctx.y += 18;

        drawText(
                ctx,
                "Submitted By",
                50,
                ctx.y,
                normal10,
                10
        );

        drawText(
                ctx,
                "Received By",
                350,
                ctx.y,
                normal10,
                10
        );

        ctx.y += 15;

        drawText(
                ctx,
                "Contractor",
                50,
                ctx.y,
                normal10,
                10
        );

        drawText(
                ctx,
                "Engineer",
                350,
                ctx.y,
                normal10,
                10
        );

        ctx.y += 15;

        // ========================================================
        // CHECKBOXES
        // ========================================================

        drawCheckbox(
                ctx,
                50,
                ctx.y
        );

        drawCheckbox(
                ctx,
                350,
                ctx.y
        );

        String inspectionStatus =
                safe(
                        rfi.getInspectionStatus()
                );

        if ("Accepted".equalsIgnoreCase(
                inspectionStatus
        )) {

            drawTick(
                    ctx,
                    50,
                    ctx.y
            );

        } else if ("Rejected".equalsIgnoreCase(
                inspectionStatus
        )) {

            drawTick(
                    ctx,
                    350,
                    ctx.y
            );
        }

        drawText(
                ctx,
                "Approved",
                70,
                ctx.y + 10,
                normal10,
                10
        );

        drawText(
                ctx,
                "Not Approved",
                370,
                ctx.y + 10,
                normal10,
                10
        );

        ctx.y += 35;

        // ========================================================
        // REMARKS
        // ========================================================

        drawText(
                ctx,
                "Remarks:",
                CONTENT_LEFT,
                ctx.y,
                bold11,
                11
        );

        ctx.y += 15;

        String remarks = "";

        if ("Rejected".equalsIgnoreCase(
                inspectionStatus
        )) {

            /*
             * Frontend initializes engineerRemarks from:
             *
             * rfi.aeRemarks
             *
             * Therefore backend must use getAeRemarks().
             */
            remarks =
                    safe(
                            rfi.getAeRemarks()
                    );
        }

        PDFont remarksFont =
                normal10;

        ctx.y =
                drawWrappedText(
                        ctx,
                        remarks,
                        50,
                        PAGE_WIDTH - 100,
                        remarksFont,
                        10,
                        ctx.y,
                        14
                );

        ctx.y += 20;
    }

    // ============================================================
    // CLIENT DESCRIPTION
    // ============================================================

    private void drawClientDescription(
            PdfContext ctx,
            RfiInspectionDetailDTO details
    ) throws IOException {

        RfiDTO rfi =
                details.getRfi();

        ensureSpace(
                ctx,
                100
        );

        PDFont bold10 =
                new PDType1Font(
                        Standard14Fonts.FontName.HELVETICA_BOLD
                );

        PDFont normal9 =
                new PDType1Font(
                        Standard14Fonts.FontName.HELVETICA
                );

        drawText(
                ctx,
                "Inspection Description (Client):",
                CONTENT_LEFT,
                ctx.y,
                bold10,
                10
        );

        ctx.y += 14;

        /*
         * Frontend:
         *
         * inspDescriptionEngg:
         *     rfiData?.inspDescriptionEngg || ""
         *
         * and it is populated from:
         *
         * rfi.enggDescriptionEnclosure
         */
        String description =
                normalizeText(
                        rfi.getEnggDescriptionEnclosure()
                );

        ctx.y =
                drawWrappedText(
                        ctx,
                        description,
                        CONTENT_LEFT,
                        500,
                        normal9,
                        9,
                        ctx.y,
                        14
                );

        ctx.y += 20;
    }

    // ============================================================
    // CATEGORY DETAILS
    // ============================================================

    private void drawCategoryDetails(
            PdfContext ctx,
            RfiInspectionDetailDTO details
    ) throws IOException {

        RfiDTO rfi =
                details.getRfi();

        String category =
                safe(
                        rfi.getRfiCategory()
                );

        // ========================================================
        // MATERIAL
        // ========================================================

        if ("MATERIAL".equalsIgnoreCase(
                category
        )) {

            List<MaterialInspectionDetailsDTO> rows =
                    details.getMaterialDetails();

            if (rows != null &&
                    !rows.isEmpty()) {

                ensureSpace(
                        ctx,
                        100
                );

                PDFont bold11 =
                        new PDType1Font(
                                Standard14Fonts.FontName.HELVETICA_BOLD
                        );

                drawText(
                        ctx,
                        "Material Details",
                        CONTENT_LEFT,
                        ctx.y,
                        bold11,
                        11
                );

                ctx.y += 8;

                List<String[]> tableRows =
                        new ArrayList<>();

                for (
                        MaterialInspectionDetailsDTO row
                                : rows
                ) {

                    tableRows.add(
                            new String[]{
                                    safe(
                                            row.getMaterial()
                                    ),
                                    safe(
                                            row.getInspectionQuantity()
                                    )
                            }
                    );
                }

                ctx.y =
                        drawTable(
                                ctx,
                                new String[]{
                                        "Material",
                                        "Inspection Quantity"
                                },
                                tableRows,
                                new float[]{
                                        320f,
                                        200f
                                }
                        );

                ctx.y += 20;
            }
        }

        // ========================================================
        // WORK
        // ========================================================

        if ("WORK".equalsIgnoreCase(
                category
        )) {

            List<WorkInspectionDetailsDTO> rows =
                    details.getWorkDetails();

            if (rows != null &&
                    !rows.isEmpty()) {

                ensureSpace(
                        ctx,
                        120
                );

                PDFont bold11 =
                        new PDType1Font(
                                Standard14Fonts.FontName.HELVETICA_BOLD
                        );

                drawText(
                        ctx,
                        "Work Details",
                        CONTENT_LEFT,
                        ctx.y,
                        bold11,
                        11
                );

                ctx.y += 8;

                List<String[]> tableRows =
                        new ArrayList<>();

                for (
                        WorkInspectionDetailsDTO row
                                : rows
                ) {

                    tableRows.add(
                            new String[]{
                                    safe(
                                            row.getActivityName()
                                    ),
                                    safe(
                                            row.getUnit()
                                    ),
                                    safe(
                                            row.getScope()
                                    ),
                                    safe(
                                            row.getCompletedTillDate()
                                    ),
                                    safe(
                                            row.getInspectionQuantity()
                                    )
                            }
                    );
                }

                ctx.y =
                        drawTable(
                                ctx,
                                new String[]{
                                        "Activity",
                                        "Unit",
                                        "Scope",
                                        "Completed Till Date",
                                        "Inspection Quantity"
                                },
                                tableRows,
                                new float[]{
                                        120f,
                                        60f,
                                        120f,
                                        110f,
                                        110f
                                }
                        );

                ctx.y += 20;
            }
        }
    }


 // ============================================================
 // MEASUREMENT
 // ============================================================

 /**
  * Mirrors the Earthwork/Blanketing section printed by pdfUtil when these
  * values exist on the RFI/inspection DTO.
  */
 private void drawEarthworkBlanketingDetails(
         PdfContext ctx,
         RfiInspectionDetailDTO details
 ) throws IOException {

     JsonNode root = objectMapper.valueToTree(details);

     List<String[]> rows = new ArrayList<>();
     addJsonDetailRow(rows, root, "FDD Test Pit Nos.",
             "fddTestPitNos", "fdd_test_pit_nos");
     addJsonDetailRow(rows, root, "Field Compaction Percentage",
             "fieldCompactionPercentage", "field_compaction_percentage");
     addJsonDetailRow(rows, root, "Manpower Deployment",
             "manpowerDeployment", "manpower_deployment");
     addJsonDetailRow(rows, root, "Manpower Deployment Details",
             "mpDeploymentDetails", "mp_deployment_details");

     if (rows.isEmpty()) {
         return;
     }

     PDFont bold = new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD);
     drawText(ctx, "Earthwork / Blanketing Inspection Details",
             CONTENT_LEFT, ctx.y, bold, 11);
     ctx.y += 8;

     ctx.y = drawTable(
             ctx,
             new String[] {"Field", "Details"},
             rows,
             new float[] {170f, 345f}
     );
     ctx.y += 15;
 }

 private void addJsonDetailRow(
         List<String[]> rows,
         JsonNode root,
         String label,
         String... aliases
 ) {
     String value = findFirstText(root, aliases);
     if (!isBlankValue(value)) {
         rows.add(new String[] {label, value});
     }
 }

 private void drawMeasurement(
         PdfContext ctx,
         RfiInspectionDetailDTO details
 ) throws IOException {

     List<MeasurementDTO> measurements = details.getMeasurements();

     if (measurements == null
             || measurements.stream().allMatch(m -> m == null)) {
         throw new IOException("Measurement record is mandatory");
     }

     RfiDTO rfi = details.getRfi();
     boolean isWork = "WORK".equalsIgnoreCase(safe(rfi.getRfiCategory()));
     boolean showBillItem = isWork && isBillItemSelected(rfi);

     List<String> headers = new ArrayList<>();
     List<Float> widths = new ArrayList<>();

     if (isWork) {
         headers.addAll(List.of("Component", "Element", "Activity", "Description"));
         // Description takes the Bill Item space when that column is hidden
         widths.addAll(List.of(52f, 45f, 55f, showBillItem ? 65f : 101f));

         if (showBillItem) {
             headers.add("Bill Item");
             widths.add(36f);
         }
     }

     headers.addAll(List.of(
             "Type of Measurement", "Units", "L", "B", "H",
             "Weight", "No.", "Total Qty."));
     widths.addAll(isWork
             ? List.of(60f, 28f, 26f, 26f, 26f, 36f, 24f, 36f)
             : List.of(120f, 50f, 45f, 45f, 45f, 70f, 55f, 85f));

     List<String[]> rows = new ArrayList<>();

     for (MeasurementDTO m : measurements) {

         if (m == null) {
             continue;
         }

         List<String> row = new ArrayList<>();

         if (isWork) {
             row.add(safe(m.getComponent()));
             row.add(safe(m.getElement()));
             row.add(safe(m.getActivityName()));
             row.add(dashIfBlank(safe(m.getDescription())));

             if (showBillItem) {
                 row.add(dashIfBlank(safe(m.getBillItem())));
             }
         }

         row.add(safe(m.getMeasurementType()));
         row.add(safe(m.getUnits()));
         row.add(number(m.getL()));
         row.add(number(m.getB()));
         row.add(number(m.getH()));
         row.add(number(m.getWeight()));
         row.add(number(m.getNo()));
         row.add(number(m.getTotalQty()));

         rows.add(row.toArray(new String[0]));
     }

     ensureSpace(ctx, 100);

     PDFont bold11 = new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD);
     drawText(ctx, "Measurement Record", CONTENT_LEFT, ctx.y, bold11, 11);
     ctx.y += 12;

     float[] columnWidths = new float[widths.size()];
     for (int i = 0; i < columnWidths.length; i++) {
         columnWidths[i] = widths.get(i);
     }

     ctx.y = drawTable(ctx, headers.toArray(new String[0]), rows, columnWidths);
     ctx.y += 20;
 }

 // ============================================================
 // BOQ DETAILS (bill item = Yes)
 // ============================================================

 /**
  * One row per measurement that has a bill item, same as the inspection form:
  * BOQ data is matched by measurement id, then by activity + bill item.
  */
 private void drawBoqDetails(
         PdfContext ctx,
         RfiInspectionDetailDTO details
 ) throws IOException {

     if (!isBillItemSelected(details.getRfi())) {
         return;
     }

     Map<String, MeasurementBoqDetailsDTO> byId = new HashMap<>();
     Map<String, MeasurementBoqDetailsDTO> byActivityAndItem = new HashMap<>();

     if (details.getMeasurementBoqDetails() != null) {
         for (MeasurementBoqDetailsDTO boq : details.getMeasurementBoqDetails()) {
             if (boq == null) {
                 continue;
             }
             byId.put(String.valueOf(boq.getId()), boq);
             byActivityAndItem.put(
                     boqKey(boq.getActivityName(), boq.getBillItemNo()), boq);
         }
     }

     List<String[]> rows = new ArrayList<>();

     for (MeasurementDTO m : details.getMeasurements()) {

         if (m == null || safe(m.getBillItem()).isEmpty()) {
             continue;
         }

         MeasurementBoqDetailsDTO info = byId.get(String.valueOf(m.getId()));
         if (info == null) {
             info = byActivityAndItem.get(
                     boqKey(m.getActivityName(), m.getBillItem()));
         }

         String unit = safe(m.getUnits());
         if (unit.isEmpty() && info != null) {
             unit = cellText(info.getUnit());
         }

         rows.add(new String[] {
                 String.valueOf(rows.size() + 1),
                 dashIfBlank(safe(m.getActivityName())),
                 safe(m.getBillItem()),
                 info == null ? "-" : cellText(info.getBillDescription()),
                 dashIfBlank(unit),
                 info == null ? "-" : cellText(info.getScope()),
                 info == null ? "-" : cellText(info.getApprovedTillDate()),
                 dashIfBlank(number(m.getTotalQty()))
         });
     }

     if (rows.isEmpty()) {
         return;
     }

     ensureSpace(ctx, 100);

     PDFont bold11 = new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD);
     drawText(ctx, "BOQ Details", CONTENT_LEFT, ctx.y, bold11, 11);
     ctx.y += 12;

     ctx.y = drawTable(
             ctx,
             new String[] {
                     "S. No.", "Activity", "Bill Item No.", "Bill Description",
                     "Unit", "Scope", "Approved till Date", "Qty. Updated"
             },
             rows,
             new float[] {28f, 75f, 45f, 150f, 35f, 50f, 70f, 62f}
     );
     ctx.y += 20;
 }

 private boolean isBillItemSelected(RfiDTO rfi) {
     return "Yes".equalsIgnoreCase(safe(rfi.getBillItem()));
 }

 private String boqKey(String activity, String billItem) {
     return safe(activity) + "|" + safe(billItem);
 }

 private String cellText(Object value) {
     if (value instanceof Number n) {
         return number(n);
     }
     return value == null ? "-" : dashIfBlank(value.toString().trim());
 }

 // ============================================================
 // TABLE
 // ============================================================

 private float drawTable(
         PdfContext ctx,
         String[] headers,
         List<String[]> rows,
         float[] columnWidths
 ) throws IOException {

     if (headers == null ||
             headers.length == 0) {

         return ctx.y;
     }

     if (columnWidths == null ||
             columnWidths.length != headers.length) {

         throw new IOException(
                 "Invalid table column configuration"
         );
     }

     // ========================================================
     // FIT TABLE TO A4 CONTENT WIDTH
     // ========================================================

     float widthSum = 0f;

     for (float width : columnWidths) {
         widthSum += width;
     }

     /*
      * If the supplied column widths are wider than the
      * available A4 content width, scale every column
      * proportionally instead of failing the RFI.
      *
      * IMPORTANT:
      * drawTable() modifies only this local array.
      * The caller's original width values are not changed.
      */

     float[] fittedColumnWidths =
             columnWidths.clone();

     if (widthSum > CONTENT_WIDTH) {

         float scale =
                 CONTENT_WIDTH / widthSum;

         for (int i = 0;
              i < fittedColumnWidths.length;
              i++) {

             fittedColumnWidths[i] =
                     fittedColumnWidths[i] * scale;
         }

         widthSum = CONTENT_WIDTH;
     }

     // ========================================================
     // FONTS
     // ========================================================

     PDFont headerFont =
             new PDType1Font(
                     Standard14Fonts.FontName.HELVETICA_BOLD
             );

     PDFont bodyFont =
             new PDType1Font(
                     Standard14Fonts.FontName.HELVETICA
             );

     float headerFontSize = 8f;
     float bodyFontSize = 8f;
     float lineHeight = 10f;

     // ========================================================
     // HEADER HEIGHT
     // ========================================================

     float headerHeight =
             calculateRowHeight(
                     headers,
                     fittedColumnWidths,
                     headerFont,
                     headerFontSize,
                     lineHeight
             );

     headerHeight =
             Math.max(
                     22f,
                     headerHeight
             );

     // ========================================================
     // ENSURE HEADER
     // ========================================================

     ensureSpace(
             ctx,
             headerHeight + 20
     );

     drawTableHeader(
             ctx,
             headers,
             fittedColumnWidths,
             headerHeight,
             headerFont,
             headerFontSize,
             lineHeight
     );

     ctx.y += headerHeight;

     // ========================================================
     // BODY
     // ========================================================

     if (rows == null ||
             rows.isEmpty()) {

         return ctx.y;
     }

     for (String[] row : rows) {

         float rowHeight =
                 calculateRowHeight(
                         row,
                         fittedColumnWidths,
                         bodyFont,
                         bodyFontSize,
                         lineHeight
                 );

         rowHeight =
                 Math.max(
                         22f,
                         rowHeight
                 );

         // ====================================================
         // PAGE BREAK
         // ====================================================

         if (
                 ctx.y + rowHeight
                         > PAGE_HEIGHT - BOTTOM_MARGIN
         ) {

             newPage(ctx);

             drawTableHeader(
                     ctx,
                     headers,
                     fittedColumnWidths,
                     headerHeight,
                     headerFont,
                     headerFontSize,
                     lineHeight
             );

             ctx.y += headerHeight;
         }

         // ====================================================
         // DRAW ROW
         // ====================================================

         drawTableRow(
                 ctx,
                 row,
                 fittedColumnWidths,
                 rowHeight,
                 bodyFont,
                 bodyFontSize,
                 lineHeight
         );

         ctx.y += rowHeight;
     }

     return ctx.y;
 }

    // ============================================================
    // TABLE HEADER
    // ============================================================

    private void drawTableHeader(
            PdfContext ctx,
            String[] headers,
            float[] columnWidths,
            float rowHeight,
            PDFont font,
            float fontSize,
            float lineHeight
    ) throws IOException {

        float x =
                CONTENT_LEFT;

        for (int i = 0;
             i < headers.length;
             i++) {

            // Match pdfUtils.js autoTable styling:
            // light-gray header fill (RGB 220, 220, 220), bold 8pt text,
            // compact cell padding, and thin light-gray grid lines.
            try (PDPageContentStream cs = contentStream(ctx)) {
                cs.setNonStrokingColor(new Color(220, 220, 220));
                cs.addRect(
                        x,
                        PAGE_HEIGHT - ctx.y - rowHeight,
                        columnWidths[i],
                        rowHeight
                );
                cs.fill();
            }

            drawCellBorder(
                    ctx,
                    x,
                    ctx.y,
                    columnWidths[i],
                    rowHeight
            );

            List<String> lines =
                    wrapText(
                            safe(headers[i]),
                            font,
                            fontSize,
                            columnWidths[i] - 8
                    );

            drawLines(
                    ctx,
                    lines,
                    x + 4,
                    ctx.y + 11,
                    font,
                    fontSize,
                    lineHeight
            );

            x += columnWidths[i];
        }
    }

    // ============================================================
    // TABLE BODY ROW
    // ============================================================

    private void drawTableRow(
            PdfContext ctx,
            String[] row,
            float[] columnWidths,
            float rowHeight,
            PDFont font,
            float fontSize,
            float lineHeight
    ) throws IOException {

        float x =
                CONTENT_LEFT;

        for (int i = 0;
             i < columnWidths.length;
             i++) {

            String value =
                    row != null &&
                            i < row.length
                            ? safe(row[i])
                            : "";

            drawCellBorder(
                    ctx,
                    x,
                    ctx.y,
                    columnWidths[i],
                    rowHeight
            );

            List<String> lines =
                    wrapText(
                            value,
                            font,
                            fontSize,
                            columnWidths[i] - 8
                    );

            drawLines(
                    ctx,
                    lines,
                    x + 4,
                    ctx.y + 11,
                    font,
                    fontSize,
                    lineHeight
            );

            x += columnWidths[i];
        }
    }

    // ============================================================
    // ROW HEIGHT
    // ============================================================

    private float calculateRowHeight(
            String[] values,
            float[] columnWidths,
            PDFont font,
            float fontSize,
            float lineHeight
    ) throws IOException {

        if (values == null) {
            return 22f;
        }

        int maxLines = 1;

        for (int i = 0;
             i < columnWidths.length;
             i++) {

            String value =
                    i < values.length
                            ? safe(values[i])
                            : "";

            List<String> lines =
                    wrapText(
                            value,
                            font,
                            fontSize,
                            columnWidths[i] - 8
                    );

            maxLines =
                    Math.max(
                            maxLines,
                            lines.size()
                    );
        }

        return maxLines
                * lineHeight
                + 8f;
    }

    // ============================================================
    // IMAGES
    // ============================================================

    private void drawImages(
            PdfContext ctx,
            RfiInspectionDetailDTO details,
            boolean contractor
    ) throws IOException {

        RfiDTO rfi =
                details.getRfi();

        String imageText =
                contractor
                        ? safe(
                                rfi.getConSiteImgs()
                        )
                        : safe(
                                rfi.getEnggSiteImgs()
                        );

        if (imageText.isBlank()) {
            return;
        }

        List<String> paths =
                splitPaths(
                        imageText
                );

        if (paths.isEmpty()) {
            return;
        }

        // --------------------------------------------------------
        // Keep frontend dimensions
        // --------------------------------------------------------

        final float imageWidth = 220f;
        final float imageHeight = 140f;

        final float columnSpacing = 250f;
        final float rowSpacing = 180f;

        final float imgStartX = 60f;

        List<Path> validPaths =
                new ArrayList<>();

        for (String path : paths) {

            Path imagePath =
                    resolveStoragePath(
                            path
                    );

            if (
                    imagePath != null &&
                    Files.exists(imagePath)
            ) {

                validPaths.add(
                        imagePath
                );
            }
        }

        if (validPaths.isEmpty()) {
            return;
        }

        ensureSpace(
                ctx,
                210
        );

        PDFont bold12 =
                new PDType1Font(
                        Standard14Fonts.FontName.HELVETICA_BOLD
                );

        drawText(
                ctx,
                contractor
                        ? "Contractor Site Images:"
                        : "Engineer Site Images:",
                CONTENT_LEFT,
                ctx.y + 10,
                bold12,
                12
        );

        ctx.y += 25;

        int imageIndex = 0;

        for (Path imagePath : validPaths) {

            int col =
                    imageIndex % 2;

            // ----------------------------------------------------
            // New row
            // ----------------------------------------------------

            if (
                    imageIndex > 0 &&
                    col == 0
            ) {

                ctx.y += rowSpacing;

                if (
                        ctx.y + imageHeight
                                > PAGE_HEIGHT - 80
                ) {

                    newPage(ctx);

                    drawText(
                            ctx,
                            contractor
                                    ? "Contractor Site Images (continuation):"
                                    : "Engineer Site Images (continuation):",
                            CONTENT_LEFT,
                            ctx.y,
                            bold12,
                            12
                    );

                    ctx.y += 20;
                }
            }

            float x =
                    imgStartX
                            + col
                            * columnSpacing;

            if (
                    ctx.y + imageHeight
                            > PAGE_HEIGHT - 80
            ) {

                newPage(ctx);

                drawText(
                        ctx,
                        contractor
                                ? "Contractor Site Images (continuation):"
                                : "Engineer Site Images (continuation):",
                        CONTENT_LEFT,
                        ctx.y,
                        bold12,
                        12
                );

                ctx.y += 20;
            }

            try {

                byte[] imageBytes =
                        Files.readAllBytes(
                                imagePath
                        );

                PDImageXObject image =
                        PDImageXObject.createFromByteArray(
                                ctx.document,
                                imageBytes,
                                imagePath
                                        .getFileName()
                                        .toString()
                        );

                try (
                        PDPageContentStream cs =
                                contentStream(ctx)
                ) {

                    cs.drawImage(
                            image,
                            x,
                            PAGE_HEIGHT
                                    - ctx.y
                                    - imageHeight,
                            imageWidth,
                            imageHeight
                    );
                }

            } catch (Exception e) {

                System.err.println(
                        "Unable to add image: "
                                + imagePath
                                + " : "
                                + e.getMessage()
                );
            }

            imageIndex++;
        }

        ctx.y += rowSpacing + 40;
    }

    // ============================================================
    // EXTERNAL PDF MERGE
    // ============================================================

    private byte[] mergeExternalPdfs(
            byte[] mainPdf,
            RfiInspectionDetailDTO details,
            boolean includeAllDocumentTypes
    ) throws IOException {

        List<Path> externalFiles =
                new ArrayList<>();

        Set<String> fingerprints =
                new HashSet<>();

        RfiDTO rfi =
                details.getRfi();

        // ========================================================
        // ENCLOSURE PDFS (first, matching the frontend merge order)
        // ========================================================

        if (includeAllDocumentTypes && details.getEnclosures() != null) {
            for (DescriptionEnclosureDTO enclosure : details.getEnclosures()) {
                if (enclosure == null) {
                    continue;
                }

                String enclosureFile = safe(enclosure.getEnclosureUploadedFile());
                if (enclosureFile.isBlank()) {
                    continue;
                }

                Path enclosurePath = resolveStoragePath(enclosureFile);
                if (enclosurePath != null
                        && Files.exists(enclosurePath)
                        && isPdf(enclosurePath)) {
                    addUniquePdf(externalFiles, fingerprints, enclosurePath);
                } else {
                    System.err.println("Enclosure PDF not found or not a PDF: " + enclosureFile);
                }
            }
        }

        // ========================================================
        // SUPPORTING DOCUMENTS
        //
        // IMPORTANT:
        // DB stores ONLY fileName/filePath.
        //
        // conSupDocs
        // enggSupDocs
        //
        // Both are parsed.
        // ========================================================

        addSupportingDocuments(
                externalFiles,
                fingerprints,
                rfi.getConSupDocs()
        );

        addSupportingDocuments(
                externalFiles,
                fingerprints,
                rfi.getEnggSupDocs()
        );

        // ========================================================
        // TEST REPORT (after supporting documents, before attachments)
        // ========================================================

        if (includeAllDocumentTypes) {
            String testReport = safe(rfi.getTestReport());
            if (!testReport.isBlank()) {
                Path testReportPath = resolveStoragePath(testReport);
                if (testReportPath != null
                        && Files.exists(testReportPath)
                        && isPdf(testReportPath)) {
                    addUniquePdf(externalFiles, fingerprints, testReportPath);
                } else {
                    System.err.println("Test report PDF not found or not a PDF: " + testReport);
                }
            }
        }

        // ========================================================
        // ATTACHMENTS
        // ========================================================

        List<RfiAttachmentDTO> attachments =
                details.getAttachments();

        if (
                attachments != null &&
                !attachments.isEmpty()
        ) {

            for (
                    RfiAttachmentDTO attachment
                            : attachments
            ) {

                String fileName =
                        safe(
                                attachment
                                        .getAttachmentFileName()
                        );

                if (fileName.isBlank()) {
                    continue;
                }

                Path attachmentPath =
                        resolveAttachmentPath(
                                fileName
                        );

                if (
                        attachmentPath == null ||
                        !Files.exists(attachmentPath)
                ) {

                    System.err.println(
                            "Attachment PDF not found: "
                                    + attachmentPath
                    );

                    continue;
                }

                if (
                        !isPdf(
                                attachmentPath
                        )
                ) {
                    continue;
                }

                addUniquePdf(
                        externalFiles,
                        fingerprints,
                        attachmentPath
                );
            }
        }

        // ========================================================
        // NOTHING TO MERGE
        // ========================================================

        if (externalFiles.isEmpty()) {
            return mainPdf;
        }

        // ========================================================
        // TEMP FILES
        // ========================================================

        Path mainTemp =
                Files.createTempFile(
                        "rfi-main-",
                        ".pdf"
                );

        Path mergedTemp =
                Files.createTempFile(
                        "rfi-merged-",
                        ".pdf"
                );

        try {

            Files.write(
                    mainTemp,
                    mainPdf
            );

            PDFMergerUtility merger =
                    new PDFMergerUtility();

            merger.setDestinationFileName(
                    mergedTemp.toString()
            );

            // Main generated inspection PDF first.

            merger.addSource(
                    mainTemp.toFile()
            );

            // Supporting documents first.

            // Attachments second.

            for (Path pdf : externalFiles) {

                merger.addSource(
                        pdf.toFile()
                );
            }

            /*
             * PDFBox 3.0.5:
             *
             * null = unrestricted main memory.
             */
            merger.mergeDocuments(
                    null
            );

            byte[] merged =
                    Files.readAllBytes(
                            mergedTemp
                    );

            if (merged.length == 0) {
                throw new IOException(
                        "Merged PDF is empty"
                );
            }

            return merged;

        } finally {

            Files.deleteIfExists(
                    mainTemp
            );

            Files.deleteIfExists(
                    mergedTemp
            );
        }
    }

    // ============================================================
    // SUPPORTING DOCUMENT PARSER
    // ============================================================

    private void addSupportingDocuments(
            List<Path> externalFiles,
            Set<String> fingerprints,
            String json
    ) {

        if (
                json == null ||
                json.isBlank()
        ) {
            return;
        }

        try {

            JsonNode root =
                    objectMapper.readTree(
                            json
                    );

            if (root == null) {
                return;
            }

            if (root.isArray()) {

                for (JsonNode node : root) {

                    addSupportingNode(
                            externalFiles,
                            fingerprints,
                            node
                    );
                }

            } else if (root.isObject()) {

                addSupportingNode(
                        externalFiles,
                        fingerprints,
                        root
                );
            }

        } catch (Exception e) {

            System.err.println(
                    "Unable to parse supporting documents JSON: "
                            + e.getMessage()
            );
        }
    }

    // ============================================================
    // SUPPORTING NODE
    // ============================================================

    private void addSupportingNode(
            List<Path> externalFiles,
            Set<String> fingerprints,
            JsonNode node
    ) {

        if (node == null) {
            return;
        }

        String fileName =
                textValue(
                        node,
                        "filePath"
                );

        if (
                fileName == null ||
                fileName.isBlank()
        ) {

            /*
             * Compatibility with possible older JSON names.
             */
            fileName =
                    textValue(
                            node,
                            "fileName"
                    );
        }

        if (
                fileName == null ||
                fileName.isBlank()
        ) {
            return;
        }

        Path path =
                resolveSupportingDocumentPath(
                        fileName
                );

        if (
                path == null ||
                !Files.exists(path)
        ) {

            System.err.println(
                    "Supporting document not found: "
                            + path
            );

            return;
        }

        if (!isPdf(path)) {
            return;
        }

        addUniquePdf(
                externalFiles,
                fingerprints,
                path
        );
    }

    // ============================================================
    // ADD UNIQUE PDF
    // ============================================================

    private void addUniquePdf(
            List<Path> files,
            Set<String> fingerprints,
            Path path
    ) {

        try {

            byte[] bytes =
                    Files.readAllBytes(
                            path
                    );

            if (bytes.length == 0) {
                return;
            }

            String fingerprint =
                    bytes.length
                            + "-"
                            + firstBytes(
                                    bytes
                            );

            if (
                    fingerprints.contains(
                            fingerprint
                    )
            ) {
                return;
            }

            fingerprints.add(
                    fingerprint
            );

            files.add(
                    path
            );

            System.out.println(
                    "PDF queued for merge: "
                            + path
            );

        } catch (Exception e) {

            System.err.println(
                    "Unable to read PDF: "
                            + path
                            + " : "
                            + e.getMessage()
            );
        }
    }

    // ============================================================
    // FIRST BYTES
    // ============================================================

    private String firstBytes(
            byte[] bytes
    ) {

        int length =
                Math.min(
                        20,
                        bytes.length
                );

        StringBuilder sb =
                new StringBuilder();

        for (int i = 0;
             i < length;
             i++) {

            if (i > 0) {
                sb.append(',');
            }

            sb.append(
                    bytes[i] & 0xff
            );
        }

        return sb.toString();
    }

    // ============================================================
    // SUPPORTING DOCUMENT PATH
    // ============================================================

    private Path resolveSupportingDocumentPath(
            String fileName
    ) {

        if (
                fileName == null ||
                fileName.isBlank()
        ) {
            return null;
        }

        String clean =
                fileName.trim();

        /*
         * Requirement:
         *
         * DB stores filename only.
         *
         * Therefore always resolve against:
         *
         * supporting.docs.upload-dir
         */

        Path fileOnly =
                Path.of(
                        clean
                ).getFileName();

        if (fileOnly == null) {
            return null;
        }

        return Path.of(
                supportingDocsUploadDir,
                fileOnly.toString()
        );
    }

    // ============================================================
    // ATTACHMENT PATH
    // ============================================================

    private Path resolveAttachmentPath(
            String fileName
    ) {

        if (
                fileName == null ||
                fileName.isBlank()
        ) {
            return null;
        }

        Path supplied =
                Path.of(
                        fileName.trim()
                );

        if (supplied.isAbsolute()) {
            return supplied;
        }

        if (
        		attachmentsUploadDir == null ||
                		attachmentsUploadDir.isBlank()
        ) {

            return supplied;
        }

        return Path.of(
        		attachmentsUploadDir,
                supplied.getFileName().toString()
        );
    }

    // ============================================================
    // PDF CHECK
    // ============================================================

    private boolean isPdf(
            Path path
    ) {

        if (
                path == null ||
                !Files.exists(path)
        ) {
            return false;
        }

        String name =
                path.getFileName()
                        .toString()
                        .toLowerCase(
                                Locale.ROOT
                        );

        return name.endsWith(
                ".pdf"
        );
    }

    // ============================================================
    // INSPECTION DETAILS LABEL
    // ============================================================

    private String buildInspectionDetailsLabel(
            RfiDTO rfi
    ) {

        String category =
                safe(
                        rfi.getRfiCategory()
                );

        if (
                "WORK".equalsIgnoreCase(
                        category
                )
        ) {

            String normalized =
                    safe(
                            rfi.getStructureType()
                    )
                            .replaceAll(
                                    "\\s+",
                                    ""
                            )
                            .toLowerCase(
                                    Locale.ROOT
                            );

            boolean earthworkOrBlanketing =
                    "earthwork".equals(
                            normalized
                    )
                            ||
                    "blanketing".equals(
                            normalized
                    );

            if (
                    earthworkOrBlanketing
            ) {

                return "Structure Type/Structure/Component/"
                        + "Element/Chainage From/Chainage To/"
                        + "Layer/Rfi-Description :";
            }

            return "Structure Type/Structure/Component/"
                    + "Element/Activity/Rfi-Description :";
        }

        if (
                "QUALITY_OR_SAFETY".equalsIgnoreCase(
                        category
                )
        ) {

            return "Structure Type/Structure/"
                    + "Rfi-Description :";
        }

        if (
                "MATERIAL".equalsIgnoreCase(
                        category
                )
        ) {

            return "Rfi-Description :";
        }

        return "Structure Type/Structure/Component/"
                + "Element/Activity/Rfi-Description :";
    }

    // ============================================================
    // INSPECTION DETAILS
    // ============================================================

    private String buildInspectionDetails(
            RfiDTO rfi
    ) {

        if (rfi == null) {
            return "";
        }

        String category =
                safe(
                        rfi.getRfiCategory()
                );

        String structureType =
                safe(
                        rfi.getStructureType()
                );

        String structure =
                safe(
                        rfi.getStructure()
                );

        String component =
                safe(
                        rfi.getComponent()
                );

        String element =
                safe(
                        rfi.getElement()
                );

        String activity =
                safe(
                        rfi.getActivity()
                );

        String selectedDescription =
                safe(
                        rfi.getRfiDescription()
                );

        String chainageFrom =
                safe(
                        rfi.getChainageFrom()
                );

        String chainageTo =
                safe(
                        rfi.getChainageTo()
                );

        String layer =
                safe(
                        rfi.getLayer()
                );

        if (
                "WORK".equalsIgnoreCase(
                        category
                )
        ) {

            String normalized =
                    structureType
                            .replaceAll(
                                    "\\s+",
                                    ""
                            )
                            .toLowerCase(
                                    Locale.ROOT
                            );

            boolean earthworkOrBlanketing =
                    "earthwork".equals(
                            normalized
                    )
                            ||
                    "blanketing".equals(
                            normalized
                    );

            if (
                    earthworkOrBlanketing
            ) {

                return joinWithSlash(
                        structureType,
                        structure,
                        component,
                        element,
                        chainageFrom,
                        chainageTo,
                        layer,
                        selectedDescription
                );
            }

            return joinWithSlash(
                    structureType,
                    structure,
                    component,
                    element,
                    activity,
                    selectedDescription
            );
        }

        if (
                "QUALITY_OR_SAFETY".equalsIgnoreCase(
                        category
                )
        ) {

            return joinWithSlash(
                    structureType,
                    structure,
                    selectedDescription
            );
        }

        if (
                "MATERIAL".equalsIgnoreCase(
                        category
                )
        ) {

            return selectedDescription;
        }

        return joinWithSlash(
                structureType,
                structure,
                component,
                element,
                activity,
                selectedDescription
        );
    }

    // ============================================================
    // JOIN
    // ============================================================

    private String joinWithSlash(
            String... values
    ) {

        List<String> nonEmpty =
                new ArrayList<>();

        if (values != null) {

            for (String value : values) {

                String clean =
                        safe(value);

                if (!clean.isEmpty()) {
                    nonEmpty.add(clean);
                }
            }
        }

        return String.join(
                " / ",
                nonEmpty
        );
    }

    // ============================================================
    // PAGE BORDER
    // ============================================================

    private void drawPageBorder(
            PdfContext ctx
    ) throws IOException {

        try (
                PDPageContentStream cs =
                        contentStream(ctx)
        ) {

            cs.setLineWidth(
                    1f
            );

            cs.setStrokingColor(Color.BLACK);
            cs.setLineWidth(0.25f);

            cs.addRect(
                    PAGE_MARGIN,
                    PAGE_MARGIN,
                    PAGE_WIDTH
                            - PAGE_MARGIN * 2,
                    PAGE_HEIGHT
                            - PAGE_MARGIN * 2
            );

            cs.stroke();
        }
    }

    // ============================================================
    // NEW PAGE
    // ============================================================

    private void newPage(
            PdfContext ctx
    ) throws IOException {

        PDPage page =
                new PDPage(
                        PDRectangle.A4
                );

        ctx.document.addPage(
                page
        );

        ctx.page =
                page;

        ctx.y =
                60f;

        drawPageBorder(
                ctx
        );
    }

    // ============================================================
    // ENSURE SPACE
    // ============================================================

    private void ensureSpace(
            PdfContext ctx,
            float needed
    ) throws IOException {

        if (
                ctx.y + needed
                        <= PAGE_HEIGHT
                        - BOTTOM_MARGIN
        ) {
            return;
        }

        newPage(
                ctx
        );
    }

    // ============================================================
    // WRAPPED TEXT
    // ============================================================

    private float drawWrappedText(
            PdfContext ctx,
            String text,
            float x,
            float maxWidth,
            PDFont font,
            float fontSize,
            float startY,
            float lineHeight
    ) throws IOException {

        String value =
                normalizeText(
                        text
                );

        List<String> lines =
                wrapText(
                        value,
                        font,
                        fontSize,
                        maxWidth
                );

        float y =
                startY;

        for (String line : lines) {

            if (
                    y + lineHeight
                            > PAGE_HEIGHT
                            - BOTTOM_MARGIN
            ) {

                newPage(
                        ctx
                );

                y =
                        ctx.y;
            }

            drawText(
                    ctx,
                    line,
                    x,
                    y,
                    font,
                    fontSize
            );

            y += lineHeight;

            ctx.y =
                    y;
        }

        return y;
    }

    // ============================================================
    // DRAW LINES
    // ============================================================

    private void drawLines(
            PdfContext ctx,
            List<String> lines,
            float x,
            float firstBaselineY,
            PDFont font,
            float fontSize,
            float lineHeight
    ) throws IOException {

        float y =
                firstBaselineY;

        for (String line : lines) {

            drawText(
                    ctx,
                    line,
                    x,
                    y,
                    font,
                    fontSize
            );

            y += lineHeight;
        }
    }

    // ============================================================
    // WRAP
    // ============================================================

    private List<String> wrapText(
            String text,
            PDFont font,
            float fontSize,
            float maxWidth
    ) throws IOException {

        List<String> lines =
                new ArrayList<>();

        String value =
                normalizeText(
                        text
                );

        if (value.isBlank()) {

            lines.add("");

            return lines;
        }

        String[] words =
                value.split(
                        "\\s+"
                );

        StringBuilder current =
                new StringBuilder();

        for (String word : words) {

            if (word == null ||
                    word.isEmpty()) {
                continue;
            }

            String candidate =
                    current.length() == 0
                            ? word
                            : current
                            + " "
                            + word;

            float width =
                    textWidth(
                            font,
                            fontSize,
                            candidate
                    );

            if (
                    width <= maxWidth
            ) {

                current =
                        new StringBuilder(
                                candidate
                        );

                continue;
            }

            if (
                    current.length() > 0
            ) {

                lines.add(
                        current.toString()
                );

                current =
                        new StringBuilder();
            }

            /*
             * Long single word.
             * Break by characters so it cannot overflow.
             */
            if (
                    textWidth(
                            font,
                            fontSize,
                            word
                    ) > maxWidth
            ) {

                StringBuilder piece =
                        new StringBuilder();

                for (
                        int i = 0;
                        i < word.length();
                        i++
                ) {

                    String candidatePiece =
                            piece.toString()
                                    + word.charAt(i);

                    if (
                            textWidth(
                                    font,
                                    fontSize,
                                    candidatePiece
                            ) <= maxWidth
                    ) {

                        piece.append(
                                word.charAt(i)
                        );

                    } else {

                        if (
                                piece.length() > 0
                        ) {

                            lines.add(
                                    piece.toString()
                            );
                        }

                        piece =
                                new StringBuilder();

                        piece.append(
                                word.charAt(i)
                        );
                    }
                }

                if (
                        piece.length() > 0
                ) {

                    current =
                            piece;
                }

            } else {

                current =
                        new StringBuilder(
                                word
                        );
            }
        }

        if (
                current.length() > 0
        ) {

            lines.add(
                    current.toString()
            );
        }

        return lines;
    }

    // ============================================================
    // TEXT WIDTH
    // ============================================================

    private float textWidth(
            PDFont font,
            float fontSize,
            String text
    ) throws IOException {

        return font.getStringWidth(
                sanitizePdfText(
                        text
                )
        ) / 1000f
                * fontSize;
    }

    // ============================================================
    // DRAW TEXT
    // ============================================================

    private void drawText(
            PdfContext ctx,
            String text,
            float x,
            float y,
            PDFont font,
            float fontSize
    ) throws IOException {

        try (
                PDPageContentStream cs =
                        contentStream(ctx)
        ) {

            cs.beginText();

            cs.setFont(
                    font,
                    fontSize
            );

            cs.setNonStrokingColor(
                    Color.BLACK
            );

            cs.newLineAtOffset(
                    x,
                    PAGE_HEIGHT - y
            );

            cs.showText(
                    sanitizePdfText(
                            text
                    )
            );

            cs.endText();
        }
    }

    // ============================================================
    // CENTER
    // ============================================================

    private void writeCentered(
            PDPageContentStream cs,
            String text,
            PDFont font,
            float fontSize,
            float centerX,
            float pdfY
    ) throws IOException {

        String safeText =
                sanitizePdfText(
                        text
                );

        float width =
                font.getStringWidth(
                        safeText
                ) / 1000f
                        * fontSize;

        cs.beginText();

        cs.setFont(
                font,
                fontSize
        );

        cs.setNonStrokingColor(
                Color.BLACK
        );

        cs.newLineAtOffset(
                centerX - width / 2,
                pdfY
        );

        cs.showText(
                safeText
        );

        cs.endText();
    }

    // ============================================================
    // FILLED BOX
    // ============================================================

    private void drawFilledBox(
            PdfContext ctx,
            float x,
            float y,
            float width,
            float height,
            Color color
    ) throws IOException {

        try (
                PDPageContentStream cs =
                        contentStream(ctx)
        ) {

            float pdfY =
                    PAGE_HEIGHT
                            - y
                            - height;

            cs.setNonStrokingColor(
                    color
            );

            cs.addRect(
                    x,
                    pdfY,
                    width,
                    height
            );

            cs.fill();

            cs.setStrokingColor(Color.BLACK);
            cs.setLineWidth(0.25f);

            cs.addRect(
                    x,
                    pdfY,
                    width,
                    height
            );

            cs.stroke();
        }
    }

    // ============================================================
    // RECTANGLE
    // ============================================================

    private void drawRectangle(
            PdfContext ctx,
            float x,
            float y,
            float width,
            float height
    ) throws IOException {

        try (
                PDPageContentStream cs =
                        contentStream(ctx)
        ) {

            // Thin, unobtrusive border for clean PDF tables and boxes.
            cs.setStrokingColor(Color.BLACK);
            cs.setLineWidth(0.25f);

            cs.addRect(
                    x,
                    PAGE_HEIGHT
                            - y
                            - height,
                    width,
                    height
            );

            cs.stroke();
        }
    }

    // ============================================================
    // CELL
    // ============================================================

    private void drawCellBorder(
            PdfContext ctx,
            float x,
            float y,
            float width,
            float height
    ) throws IOException {

        try (PDPageContentStream cs = contentStream(ctx)) {
            // jsPDF-AutoTable's grid theme uses subtle, thin cell borders.
            cs.setStrokingColor(new Color(200, 200, 200));
            cs.setLineWidth(0.25f);
            cs.addRect(
                    x,
                    PAGE_HEIGHT - y - height,
                    width,
                    height
            );
            cs.stroke();
        }
    }

    // ============================================================
    // FILLED CELL
    // ============================================================

    private void drawFilledCell(
            PdfContext ctx,
            float x,
            float y,
            float width,
            float height,
            Color color
    ) throws IOException {

        drawFilledBox(
                ctx,
                x,
                y,
                width,
                height,
                color
        );
    }

    // ============================================================
    // CHECKBOX
    // ============================================================

    private void drawCheckbox(
            PdfContext ctx,
            float x,
            float y
    ) throws IOException {

        drawRectangle(
                ctx,
                x,
                y,
                12,
                12
        );
    }

 // ============================================================
 // TICK
 // ============================================================

 private void drawTick(
         PdfContext ctx,
         float x,
         float y
 ) throws IOException {

     try (
             PDPageContentStream cs =
                     contentStream(ctx)
     ) {

         cs.setLineWidth(1.5f);

         float startX = x + 2;
         float startY =
                 PAGE_HEIGHT - y - 4;

         float middleX = x + 5;
         float middleY =
                 PAGE_HEIGHT - y - 8;

         float endX = x + 12;
         float endY =
                 PAGE_HEIGHT - y - 1;

         cs.moveTo(
                 startX,
                 startY
         );

         cs.lineTo(
                 middleX,
                 middleY
         );

         cs.lineTo(
                 endX,
                 endY
         );

         cs.stroke();

         cs.setLineWidth(1f);
     }
 }

    // ============================================================
    // CONTENT STREAM
    // ============================================================

    private PDPageContentStream contentStream(
            PdfContext ctx
    ) throws IOException {

        return new PDPageContentStream(
                ctx.document,
                ctx.page,
                PDPageContentStream.AppendMode.APPEND,
                true
        );
    }

    // ============================================================
    // STORAGE PATH
    // ============================================================

    private Path resolveStoragePath(
            String value
    ) {

        if (
                value == null ||
                value.isBlank()
        ) {
            return null;
        }

        String clean =
                value.trim();

        Path supplied =
                Path.of(clean);

        if (
                supplied.isAbsolute()
        ) {

            return supplied;
        }

        if (
                fileStoragePath == null ||
                fileStoragePath.isBlank()
        ) {

            return supplied;
        }

        return Path.of(
                fileStoragePath,
                clean
        );
    }

    // ============================================================
    // SPLIT PATHS
    // ============================================================

    private List<String> splitPaths(
            String value
    ) {

        List<String> result =
                new ArrayList<>();

        if (
                value == null ||
                value.isBlank()
        ) {
            return result;
        }

        String[] parts =
                value.split(
                        "[,;]"
                );

        for (String part : parts) {

            if (
                    part != null &&
                    !part.trim().isEmpty()
            ) {

                result.add(
                        part.trim()
                );
            }
        }

        return result;
    }

    // ============================================================
    // JSON VALUE
    // ============================================================

    private String textValue(
            JsonNode node,
            String field
    ) {

        if (
                node == null ||
                field == null
        ) {
            return null;
        }

        JsonNode value =
                node.get(field);

        if (
                value == null ||
                value.isNull()
        ) {
            return null;
        }

        String text =
                value.asText();

        return text == null
                ? null
                : text.trim();
    }

    // ============================================================
    // SAFE
    // ============================================================

    private String safe(
            String value
    ) {

        if (
                value == null ||
                value.trim().isEmpty()
        ) {

            return "";
        }

        return value.trim();
    }

    // ============================================================
    // NORMALIZE
    // ============================================================

    private String normalizeText(
            String value
    ) {

        return String.valueOf(
                        value == null
                                ? ""
                                : value
                )
                .replace(
                        "\r\n",
                        "\n"
                )
                .replace(
                        "\n",
                        " "
                )
                .replaceAll(
                        "\\s+",
                        " "
                )
                .trim();
    }

    // ============================================================
    // NUMBER
    // ============================================================

    private String number(
            Number value
    ) {

        if (value == null) {
            return "";
        }

        return new BigDecimal(value.toString())
                .stripTrailingZeros()
                .toPlainString();
    }

    // ============================================================
    // DATE
    // ============================================================

    private String formatDate(
            String value
    ) {

        if (
                value == null ||
                value.isBlank()
        ) {
            return "";
        }

        String clean =
                value.trim();

        // --------------------------------------------------------
        // Epoch milliseconds
        // --------------------------------------------------------

        try {

            long epoch =
                    Long.parseLong(
                            clean
                    );

            return new SimpleDateFormat(
                    "dd/MM/yyyy HH:mm",
                    Locale.ENGLISH
            ).format(
                    new Date(epoch)
            );

        } catch (Exception ignored) {
        }

        // --------------------------------------------------------
        // DD-MM-YYYY HH:mm
        // --------------------------------------------------------

        String[] patterns =
                new String[]{
                        "dd-MM-yyyy HH:mm",
                        "dd-MM-yyyy HH:mm:ss",
                        "dd/MM/yyyy HH:mm",
                        "dd/MM/yyyy HH:mm:ss",
                        "yyyy-MM-dd HH:mm",
                        "yyyy-MM-dd HH:mm:ss"
                };

        for (String pattern : patterns) {

            try {

                Date date =
                        new SimpleDateFormat(
                                pattern,
                                Locale.ENGLISH
                        ).parse(
                                clean
                        );

                return new SimpleDateFormat(
                        "dd/MM/yyyy HH:mm",
                        Locale.ENGLISH
                ).format(
                        date
                );

            } catch (ParseException ignored) {
            }
        }

        return clean;
    }

    // ============================================================
    // PDF TEXT SANITIZATION
    // ============================================================

    private String sanitizePdfText(
            String text
    ) {

        if (text == null) {
            return "";
        }

        // Helvetica supports only WinAnsi characters; anything else
        // would make PDFBox throw and stop the whole PDF.
        CharsetEncoder encoder =
                Charset.forName("windows-1252").newEncoder();

        StringBuilder clean = new StringBuilder(text.length());

        for (char c : text.toCharArray()) {
            if (Character.isISOControl(c)) {
                clean.append(' ');
            } else {
                clean.append(encoder.canEncode(c) ? c : '?');
            }
        }

        return clean.toString();
    }

    // ============================================================
    // CONTEXT
    // ============================================================

    private static class ValidationPdfInsert {

        // 1-based page of the generated document after which the PDFs go
        private final int afterPage;

        private final List<Path> pdfPaths;

        private final String endText;

        private ValidationPdfInsert(
                int afterPage,
                List<Path> pdfPaths,
                String endText
        ) {
            this.afterPage = afterPage;
            this.pdfPaths = pdfPaths;
            this.endText = endText;
        }
    }

    private static class PdfContext {

        private final PDDocument document;

        private PDPage page;

        private float y;

        // Supporting PDFs of each validation, merged right after that
        // validation's page(s) once the main document has been saved.
        private final List<ValidationPdfInsert> validationInserts =
                new ArrayList<>();

        private PdfContext(
                PDDocument document,
                PDPage page
        ) {

            this.document =
                    document;

            this.page =
                    page;

            this.y =
                    60f;
        }
    }
}