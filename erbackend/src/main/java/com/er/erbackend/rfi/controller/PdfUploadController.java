package com.er.erbackend.rfi.controller;

import java.awt.Color;
import java.io.File;
import java.io.IOException;
import java.nio.file.AtomicMoveNotSupportedException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.ThreadLocalRandom;

import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.font.PDFont;
import org.apache.pdfbox.pdmodel.font.PDType1Font;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.er.erbackend.rfi.constants.ESignStatus;
import com.er.erbackend.rfi.entity.RFI;
import com.er.erbackend.rfi.repository.RFIRepository;

import lombok.RequiredArgsConstructor;


import org.apache.pdfbox.Loader;

import org.apache.pdfbox.pdmodel.font.Standard14Fonts;


@RestController
@RequestMapping("/rfi")
@RequiredArgsConstructor
public class PdfUploadController {
	
	
	private final RFIRepository rfiRepository;

    @Value("${rfi.pdf.storage-path}")
    private String pdfStoragePath;

    @PostMapping("/uploadPdfContractor")
    public ResponseEntity<String> uploadPdf(
            @RequestParam("pdf") MultipartFile pdfFile,
            @RequestParam("rfiId") String rfiId
    ) throws IOException {

        if (pdfFile.isEmpty()) {
            return ResponseEntity.badRequest().body("Uploaded PDF is empty.");
        }

        Path dirPath = Paths.get(pdfStoragePath);
        if (!Files.exists(dirPath)) {
            Files.createDirectories(dirPath);
        }

        String safeRfiId = rfiId.replaceAll("[^a-zA-Z0-9_-]", "_");
        Path finalPath = dirPath.resolve(safeRfiId + ".pdf");

        // Write to a unique temp file first — avoids colliding with any lock
        // on the final filename, and avoids partial/corrupt files if the
        // write is interrupted midway.
        Path tempPath = dirPath.resolve(safeRfiId + "_" + UUID.randomUUID() + ".tmp");

        IOException lastError = null;
        boolean written = false;

        // Retry a few times — handles transient locks from OneDrive sync,
        // antivirus scanning, or a lingering read handle from another request.
        for (int attempt = 1; attempt <= 3 && !written; attempt++) {
            try {
                pdfFile.transferTo(tempPath.toFile());
                written = true;
            } catch (IOException e) {
                lastError = e;
                System.err.println("Attempt " + attempt + " failed writing temp file: " + e.getMessage());
                try {
                    Thread.sleep(300L * attempt); // small backoff: 300ms, 600ms, 900ms
                } catch (InterruptedException ignored) {
                    Thread.currentThread().interrupt();
                }
            }
        }

        if (!written) {
            // Clean up any partial temp file
            try { Files.deleteIfExists(tempPath); } catch (IOException ignored) {}
            System.err.println("Failed to save PDF after retries: " + lastError);
            return ResponseEntity.status(500)
                    .body("Failed to save PDF after multiple attempts: "
                            + (lastError != null ? lastError.getMessage() : "unknown error"));
        }

        // Move into place atomically where possible; falls back to normal move
        // if the filesystem doesn't support atomic moves across the given paths.
        try {
            try {
                Files.move(tempPath, finalPath,
                        StandardCopyOption.REPLACE_EXISTING,
                        StandardCopyOption.ATOMIC_MOVE);
            } catch (AtomicMoveNotSupportedException amnse) {
                Files.move(tempPath, finalPath, StandardCopyOption.REPLACE_EXISTING);
            }
        } catch (IOException e) {
            try { Files.deleteIfExists(tempPath); } catch (IOException ignored) {}
            System.err.println("Failed to move temp file into place: " + e.getMessage());
            return ResponseEntity.status(500)
                    .body("Failed to finalize PDF save: " + e.getMessage());
        }

        return ResponseEntity.ok("PDF saved successfully at: " + finalPath.toAbsolutePath());
    }
    
    
    
    private List<String> wrapText(String text, float maxWidth, PDFont font, float fontSize) throws IOException {
        List<String> lines = new ArrayList<>();
        StringBuilder currentLine = new StringBuilder();

        // Split by space while preserving punctuation spacing
        for (String word : text.split("(?<=\\s)")) {
            String testLine = currentLine + word;
            float textWidth = font.getStringWidth(testLine.trim()) / 1000 * fontSize;

            if (textWidth > maxWidth && currentLine.length() > 0) {
                // add the current line and start a new one
                lines.add(currentLine.toString().trim());
                currentLine = new StringBuilder(word.trim());
            } else {
                currentLine.append(word);
            }
        }

        // add the last line
        if (currentLine.length() > 0) {
            lines.add(currentLine.toString().trim());
        }

        return lines;
    }
    
    private void drawTickMark(PDPageContentStream content, float x, float y) throws IOException {
        content.setStrokingColor(Color.BLACK);
        content.setLineWidth(1.5f);
        content.moveTo(x - 2, y + 5);
        content.lineTo(x + 3, y - 1);
        content.lineTo(x + 10, y + 10);
        content.stroke();
    }   
    
    
    
    
    // =========================================================
    // FIXED LAYOUT CONSTANTS
    //
    // These MUST match pdfUtils.js:
    //   PART2_Y            -> const PART2_Y = 465
    //   ENGG_DATE_ROW_Y    -> 2nd row of Part I (rowY = 225 + 12 + 8)
    //
    // All values are measured from the TOP of the page (jsPDF style)
    // and converted to PDFBox coordinates (origin = bottom-left)
    // using: pdfY = pageHeight - topY
    // =========================================================
    private static final float PART2_Y = 465f;
    private static final float ENGG_DATE_ROW_Y = 245f;

    private static final float TICK_BOX_Y = PART2_Y + 45f;      // checkbox top
    private static final float REMARKS_Y = PART2_Y + 105f;      // first remarks line baseline
    private static final float REMARKS_MAX_BOTTOM = 745f;       // same limit as pdfUtils.js
    private static final float APPROVED_BOX_X = 50f;            // "Approved" checkbox (left)
    private static final float NOT_APPROVED_BOX_X = 350f;       // "Not Approved" checkbox (right)


    // =========================================================
    // DRAW TICK INSIDE A 12x12 CHECKBOX
    //
    // Same geometry as the tick drawn by pdfUtils.js.
    // boxX / boxTopY are in jsPDF coordinates (top-left origin).
    // =========================================================
    private void drawApprovalTick(
            PDPageContentStream content,
            float boxX,
            float boxTopY,
            float pageHeight
    ) throws IOException {

        content.setStrokingColor(Color.BLACK);
        content.setLineWidth(1.5f);

        content.moveTo(boxX + 2, pageHeight - (boxTopY + 6));
        content.lineTo(boxX + 5, pageHeight - (boxTopY + 9));
        content.lineTo(boxX + 10, pageHeight - (boxTopY + 2));
        content.stroke();
    }



    @PostMapping("/rfi/uploadPdf/Engg")
    public ResponseEntity<String> uploadPdfEngineer(
            @RequestParam("inspectionStatus") String inspectionStatus,
            @RequestParam("engineerRemarks") String engRemarks,
            @RequestParam("pdf") MultipartFile pdfFile,
            @RequestParam("rfiId") String rfiId
    ) throws IOException {

        // =========================================================
        // VALIDATE PDF
        // =========================================================

        if (pdfFile == null || pdfFile.isEmpty()) {

            return ResponseEntity
                    .badRequest()
                    .body("Generated PDF is empty.");
        }


        // =========================================================
        // PARSE RFI ID
        // =========================================================

        Long longRfiId;

        try {

            longRfiId = Long.parseLong(rfiId);

        } catch (NumberFormatException e) {

            return ResponseEntity
                    .badRequest()
                    .body("Invalid RFI ID: " + rfiId);
        }


        // =========================================================
        // FIND RFI
        // =========================================================

        Optional<RFI> rfiOpt =
                rfiRepository.findById(longRfiId);

        if (rfiOpt.isEmpty()) {

            return ResponseEntity
                    .badRequest()
                    .body("RFI Not Found!");
        }

        RFI rfi = rfiOpt.get();


        // =========================================================
        // CHECK RFI REQUIRED
        // =========================================================

        String rfiRequired =
                rfi.getRfiRequired();

        boolean directEngineerSubmission =
                "NO".equalsIgnoreCase(
                        rfiRequired != null
                                ? rfiRequired.trim()
                                : ""
                );


        // =========================================================
        // CREATE PDF DIRECTORY
        // =========================================================

        File pdfDir =
                new File(pdfStoragePath);

        if (!pdfDir.exists() && !pdfDir.mkdirs()) {

            return ResponseEntity
                    .status(500)
                    .body(
                            "Unable to create PDF storage directory."
                    );
        }


        // =========================================================
        // DIRECT ENGINEER SUBMISSION
        //
        // RFI REQUIRED = NO
        // =========================================================

        if (directEngineerSubmission) {

            // -----------------------------------------------------
            // GENERATE TRANSACTION ID
            // -----------------------------------------------------

            long timestamp =
                    System.currentTimeMillis();

            int randomSuffix =
                    ThreadLocalRandom
                            .current()
                            .nextInt(0, 1000);

            String txnId =
                    String.valueOf(timestamp)
                            + String.format(
                                    "%03d",
                                    randomSuffix
                            );


            // -----------------------------------------------------
            // CREATE FINAL ENGINEER PDF
            //
            // REQUIRED NAME:
            //
            // signed_engineer_<txnId>.pdf
            // -----------------------------------------------------

            String engineerFileName =
                    "signed_engineer_"
                            + txnId
                            + ".pdf";

            File finalPdf =
                    new File(
                            pdfDir,
                            engineerFileName
                    );


            // -----------------------------------------------------
            // SAVE PDF FILE
            // -----------------------------------------------------

            try {

                pdfFile.transferTo(finalPdf);

            } catch (Exception e) {

                return ResponseEntity
                        .status(500)
                        .body(
                                "Error saving Engineer PDF: "
                                        + e.getMessage()
                        );
            }


            // -----------------------------------------------------
            // SAVE TRANSACTION + E-SIGN DETAILS
            //
            // Store ONLY the file name in DB.
            // -----------------------------------------------------

            int updatedRows =
                    rfiRepository.updateTxnIdAndESignDetails(
                            longRfiId,
                            txnId,
                            ESignStatus.ENGG_SUCCESS,
                            engineerFileName
                    );


            // -----------------------------------------------------
            // CHECK DATABASE UPDATE
            // -----------------------------------------------------

            if (updatedRows == 0) {

                // Cleanup PDF because DB update failed
                if (finalPdf.exists()) {
                    finalPdf.delete();
                }

                return ResponseEntity
                        .status(500)
                        .body(
                                "Unable to save Transaction ID "
                                        + "and Engineer PDF details for RFI."
                        );
            }


            // -----------------------------------------------------
            // UPDATE ENTITY OBJECT
            //
            // Store ONLY file name.
            // -----------------------------------------------------

            rfi.setTxn_id(txnId);

            rfi.setEStatus(
                    ESignStatus.ENGG_SUCCESS
            );

            rfi.setESignedFilePath(
                    engineerFileName
            );


            // -----------------------------------------------------
            // DIRECT ENGINEER SUBMISSION SUCCESS
            // -----------------------------------------------------

            return ResponseEntity.ok(
                    "Engineer PDF uploaded successfully: "
                            + engineerFileName
            );
        }


        // =========================================================
        // RFI REQUIRED = YES
        // =========================================================

        String txnId =
                rfi.getTxn_id();

        if (txnId == null || txnId.isBlank()) {

            return ResponseEntity
                    .badRequest()
                    .body(
                            "Transaction ID not found for RFI."
                    );
        }


        // =========================================================
        // TEMP ENGINEER PDF
        //
        // ONLY FOR RFI REQUIRED = YES
        // =========================================================

        File finalPdf =
                new File(
                        pdfDir,
                        "signed_"
                                + txnId
                                + "_temp.pdf"
                );


        // =========================================================
        // CONTRACTOR SIGNED PDF
        // =========================================================

        File contractorPdf =
                new File(
                        pdfDir,
                        "signed_"
                                + txnId
                                + ".pdf"
                );

        if (!contractorPdf.exists()) {

            return ResponseEntity
                    .badRequest()
                    .body(
                            "Contractor signed PDF not found!"
                    );
        }


        // =========================================================
        // ENGINEER SUBMISSION DATE/TIME
        // =========================================================

        String engineerSubmittedOn =
                LocalDateTime
                        .now()
                        .format(
                                DateTimeFormatter.ofPattern(
                                        "dd/MM/yyyy HH:mm"
                                )
                        );


        // =========================================================
        // LOAD CONTRACTOR + ENGINEER PDFs
        //
        // PDFBox 3.0.5:
        //
        // PDDocument.load(...)
        // is replaced by
        // Loader.loadPDF(...)
        // =========================================================

        try (
                PDDocument contractorDoc =
                        Loader.loadPDF(contractorPdf);

                PDDocument engineerDoc =
                        Loader.loadPDF(pdfFile.getBytes());

                PDDocument newDoc =
                        new PDDocument()
        ) {


            // =====================================================
            // IMPORT FIRST PAGE FROM CONTRACTOR PDF
            // =====================================================

            PDPage firstPage =
                    contractorDoc.getPage(0);

            PDPage importedPage =
                    newDoc.importPage(firstPage);


            // =====================================================
            // PAGE DIMENSIONS
            // =====================================================

            float pageHeight =
                    importedPage
                            .getMediaBox()
                            .getHeight();

            float x = 465;

            float y =
                    pageHeight - ENGG_DATE_ROW_Y;


            // =====================================================
            // FONTS
            //
            // PDFBox 3.0.5
            // =====================================================

            PDFont tickFont =
                    new PDType1Font(
                            Standard14Fonts.FontName.HELVETICA_BOLD
                    );

            PDFont remarkFont =
                    new PDType1Font(
                            Standard14Fonts.FontName.HELVETICA
                    );


            // =====================================================
            // ADD ENGINEER DETAILS TO FIRST PAGE
            // =====================================================

            try (
                    PDPageContentStream content =
                            new PDPageContentStream(
                                    newDoc,
                                    importedPage,
                                    PDPageContentStream.AppendMode.APPEND,
                                    true,
                                    true
                            )
            ) {


                // -------------------------------------------------
                // DRAW APPROVED / NOT APPROVED TICK
                //
                // Accepted -> left box, Rejected -> right box
                // (positions are fixed, see layout constants)
                // -------------------------------------------------

                if ("Accepted".equalsIgnoreCase(
                        inspectionStatus
                )) {

                    drawApprovalTick(
                            content,
                            APPROVED_BOX_X,
                            TICK_BOX_Y,
                            pageHeight
                    );

                } else if ("Rejected".equalsIgnoreCase(
                        inspectionStatus
                )) {

                    drawApprovalTick(
                            content,
                            NOT_APPROVED_BOX_X,
                            TICK_BOX_Y,
                            pageHeight
                    );
                }


                // -------------------------------------------------
                // ENGINEER SUBMITTED DATE
                // -------------------------------------------------

                content.setFont(
                        remarkFont,
                        10
                );

                content.beginText();

                content.newLineAtOffset(
                        x,
                        y
                );

                content.showText(
                        engineerSubmittedOn
                );

                content.endText();


                // -------------------------------------------------
                // ENGINEER REMARKS
                // -------------------------------------------------

                if (engRemarks != null
                        && !engRemarks.isBlank()) {

                    content.setFont(
                            remarkFont,
                            10
                    );

                    float startX = 50;

                    float startY =
                            pageHeight - REMARKS_Y;

                    float maxWidth = 495;

                    float lineHeight = 12;

                    // Same line limit as pdfUtils.js (stops above signatures)
                    int maxLines =
                            (int) Math.max(
                                    1,
                                    Math.floor(
                                            (REMARKS_MAX_BOTTOM - REMARKS_Y)
                                                    / lineHeight
                                    ) + 1
                            );

                    List<String> lines =
                            new ArrayList<>(
                                    wrapText(
                                            engRemarks,
                                            maxWidth,
                                            remarkFont,
                                            10
                                    )
                            );

                    if (lines.size() > maxLines) {

                        lines =
                                new ArrayList<>(
                                        lines.subList(0, maxLines)
                                );

                        String last =
                                lines.get(maxLines - 1);

                        lines.set(
                                maxLines - 1,
                                last.replaceAll("\\s*\\S{0,3}$", "")
                                        + " ..."
                        );
                    }


                    for (String line : lines) {

                        content.beginText();

                        content.newLineAtOffset(
                                startX,
                                startY
                        );

                        content.showText(line);

                        content.endText();

                        startY -= lineHeight;
                    }
                }
            }


            // =====================================================
            // IMPORT REMAINING ENGINEER PDF PAGES
            // =====================================================

            for (
                    int i = 1;
                    i < engineerDoc.getNumberOfPages();
                    i++
            ) {

                PDPage page =
                        engineerDoc.getPage(i);

                newDoc.importPage(page);
            }


            // =====================================================
            // SAVE TEMP PDF
            //
            // ONLY RFI REQUIRED = YES
            // =====================================================

            newDoc.save(finalPdf);

        } catch (Exception e) {

            return ResponseEntity
                    .status(500)
                    .body(
                            "Error updating PDF: "
                                    + e.getMessage()
                    );
        }


        // =========================================================
        // SUCCESS
        // =========================================================

        return ResponseEntity.ok(
                "Engineer PDF saved successfully: "
                        + finalPdf.getName()
        );
    }


  
}
