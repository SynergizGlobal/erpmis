package com.er.erbackend.rfi.service;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.text.ParseException;
import java.text.SimpleDateFormat;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Date;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;

import org.apache.pdfbox.multipdf.PDFMergerUtility;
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
import com.er.erbackend.rfi.dto.MaterialInspectionDetailsDTO;
import com.er.erbackend.rfi.dto.MeasurementDTO;
import com.er.erbackend.rfi.dto.RfiAttachmentDTO;
import com.er.erbackend.rfi.dto.RfiDTO;
import com.er.erbackend.rfi.dto.RfiInspectionDetailsDTO;
import com.er.erbackend.rfi.dto.WorkInspectionDetailsDTO;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class NoRfiInspectionPdfService {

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
    @Value("${rfi.file.storage-path:}")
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

    public byte[] generatePdf(
            RfiInspectionDetailsDTO details
    ) throws IOException {

        if (details == null) {
            throw new IOException(
                    "RFI inspection details are null"
            );
        }

        if (details.getRfi() == null) {
            throw new IOException(
                    "RFI data is null"
            );
        }

        if (details.getMeasurements() == null) {
            throw new IOException(
                    "Measurement record is mandatory"
            );
        }

        try (PDDocument document = new PDDocument()) {

            // ====================================================
            // FIRST PAGE
            // ====================================================

            PDPage firstPage =
                    new PDPage(PDRectangle.A4);

            document.addPage(firstPage);

            PdfContext ctx =
                    new PdfContext(
                            document,
                            firstPage
                    );

            drawPageBorder(ctx);

            // ====================================================
            // HEADER
            // ====================================================

            drawHeader(ctx);

            // ====================================================
            // MAIN HEADER INFORMATION
            // Contract / Engineer / Contractor
            // ====================================================

            drawMainInformation(
                    ctx,
                    details
            );

            // ====================================================
            // PART I
            // ====================================================

            drawPartOne(
                    ctx,
                    details
            );

            // ====================================================
            // PART II
            // ====================================================

            drawPartTwo(
                    ctx,
                    details
            );

            // ====================================================
            // CLIENT DESCRIPTION
            // ====================================================

            drawClientDescription(
                    ctx,
                    details
            );

            // ====================================================
            // MATERIAL / WORK DETAILS
            // ====================================================

            drawCategoryDetails(
                    ctx,
                    details
            );

            // ====================================================
            // MEASUREMENT
            // ====================================================

            drawMeasurement(
                    ctx,
                    details.getMeasurements()
            );

            // ====================================================
            // SITE IMAGES
            // ====================================================

            drawImages(
                    ctx,
                    details,
                    true
            );

            drawImages(
                    ctx,
                    details,
                    false
            );

            // ====================================================
            // SAVE MAIN PDF
            // ====================================================

            ByteArrayOutputStream mainOutput =
                    new ByteArrayOutputStream();

            document.save(mainOutput);

            byte[] mainPdf =
                    mainOutput.toByteArray();

            if (mainPdf.length == 0) {
                throw new IOException(
                        "Generated main PDF is empty"
                );
            }

            // ====================================================
            // MERGE SUPPORTING DOCUMENTS + ATTACHMENTS
            // ====================================================

            return mergeExternalPdfs(
                    mainPdf,
                    details
            );
        }
    }

    // ============================================================
    // HEADER
    // ============================================================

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
         RfiInspectionDetailsDTO details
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
            RfiInspectionDetailsDTO details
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
            RfiInspectionDetailsDTO details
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
            RfiInspectionDetailsDTO details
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
            RfiInspectionDetailsDTO details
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

 private void drawMeasurement(
         PdfContext ctx,
         List<MeasurementDTO> measurements
 ) throws IOException {

     if (measurements == null || measurements.isEmpty()) {

         throw new IOException(
                 "Measurement record is mandatory"
         );
     }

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
             "Measurement Record",
             CONTENT_LEFT,
             ctx.y,
             bold11,
             11
     );

     ctx.y += 12;

     List<String[]> rows =
             new ArrayList<>();

     // ========================================================
     // ONE ROW FOR EACH ACTIVITY / MEASUREMENT
     // ========================================================

     for (MeasurementDTO measurement : measurements) {

         if (measurement == null) {
             continue;
         }

         rows.add(
                 new String[]{
                         // Activity Name
                         safe(
                                 measurement.getActivityName()
                         ),

                         // Type of Measurement
                         safe(
                                 measurement.getMeasurementType()
                         ),

                         // Units
                         safe(
                                 measurement.getUnits()
                         ),

                         // Length
                         number(
                                 measurement.getL()
                         ),

                         // Breadth
                         number(
                                 measurement.getB()
                         ),

                         // Height
                         number(
                                 measurement.getH()
                         ),

                         // Weight
                         number(
                                 measurement.getWeight()
                         ),

                         // No.
                         number(
                                 measurement.getNo()
                         ),

                         // Total Qty
                         number(
                                 measurement.getTotalQty()
                         )
                 }
         );
     }

     if (rows.isEmpty()) {

         throw new IOException(
                 "Measurement record is mandatory"
         );
     }

     // ========================================================
     // DRAW TABLE
     // ========================================================

     ctx.y =
             drawTable(
                     ctx,

                     new String[]{
                             "Activity Name",
                             "Type of Measurement",
                             "Units",
                             "L",
                             "B",
                             "H",
                             "Weight",
                             "No.",
                             "Total Qty."
                     },

                     rows,

                     new float[]{
                             100f,  // Activity Name
                             95f,   // Type of Measurement
                             45f,   // Units
                             38f,   // L
                             38f,   // B
                             38f,   // H
                             55f,   // Weight
                             40f,   // No.
                             75f    // Total Qty.
                     }
             );

     ctx.y += 20;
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

            drawFilledCell(
                    ctx,
                    x,
                    ctx.y,
                    columnWidths[i],
                    rowHeight,
                    new Color(
                            220,
                            220,
                            220
                    )
            );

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
            RfiInspectionDetailsDTO details,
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
            RfiInspectionDetailsDTO details
    ) throws IOException {

        List<Path> externalFiles =
                new ArrayList<>();

        Set<String> fingerprints =
                new HashSet<>();

        RfiDTO rfi =
                details.getRfi();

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
                fileStoragePath == null ||
                fileStoragePath.isBlank()
        ) {

            return supplied;
        }

        return Path.of(
                fileStoragePath,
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

            cs.setStrokingColor(
                    Color.BLACK
            );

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

            cs.setStrokingColor(
                    Color.BLACK
            );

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

            cs.setStrokingColor(
                    Color.BLACK
            );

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

        drawRectangle(
                ctx,
                x,
                y,
                width,
                height
        );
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

        return String.valueOf(
                value
        );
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

        return text
                .replace(
                        "\u0000",
                        ""
                )
                .replace(
                        "\u0001",
                        ""
                );
    }

    // ============================================================
    // CONTEXT
    // ============================================================

    private static class PdfContext {

        private final PDDocument document;

        private PDPage page;

        private float y;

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