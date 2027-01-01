package com.er.erbackend.rfi.serviceImpl;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.IOException;

import java.time.LocalDate;

import java.util.ArrayList;

import java.util.HashMap;

import java.util.HashSet;

import java.util.LinkedHashMap;

import java.util.List;

import java.util.Locale;

import java.util.Map;

import java.util.Set;

import java.util.stream.Collectors;

import com.lowagie.text.Document;
import com.lowagie.text.Element;
import com.lowagie.text.PageSize;
import com.lowagie.text.Paragraph;
import com.lowagie.text.Phrase;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;

import org.apache.pdfbox.Loader;
import org.apache.pdfbox.multipdf.PDFMergerUtility;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.poi.ss.usermodel.BorderStyle;

import org.apache.poi.ss.usermodel.Cell;

import org.apache.poi.ss.usermodel.CellStyle;

import org.apache.poi.ss.usermodel.FillPatternType;

import org.apache.poi.ss.usermodel.Font;

import org.apache.poi.ss.usermodel.HorizontalAlignment;

import org.apache.poi.ss.usermodel.IndexedColors;

import org.apache.poi.ss.usermodel.Row;

import org.apache.poi.ss.usermodel.Sheet;

import org.apache.poi.ss.usermodel.VerticalAlignment;

import org.apache.poi.ss.usermodel.Workbook;

import org.apache.poi.ss.util.CellRangeAddress;

import org.apache.poi.xssf.usermodel.DefaultIndexedColorMap;

import org.apache.poi.xssf.usermodel.XSSFCellStyle;

import org.apache.poi.xssf.usermodel.XSSFColor;

import org.apache.poi.xssf.usermodel.XSSFWorkbook;

import org.springframework.http.HttpStatus;

import org.springframework.stereotype.Service;

import org.springframework.transaction.annotation.Transactional;

import org.springframework.web.server.ResponseStatusException;

import com.er.erbackend.rfi.dto.RfiInspectionDetailDTO;
import com.er.erbackend.rfi.dto.RfiMeasurementDTO;

import com.er.erbackend.rfi.dto.RfiMeasurementProjection;

import com.er.erbackend.rfi.dto.RfiSummaryDTO;

import com.er.erbackend.rfi.dto.RfiSummaryProjection;
import com.er.erbackend.rfi.entity.RFI;
import com.er.erbackend.rfi.repository.RFIRepository;
import com.er.erbackend.rfi.service.RfiLogService;
import com.er.erbackend.rfi.service.RfiSummaryService;
import com.er.erbackend.rfi.service.RfiValidationService;
import com.er.erbackend.rfi.service.ValidationPdfGenerationService;

import lombok.RequiredArgsConstructor;

@Service

@Transactional(readOnly = true)

@RequiredArgsConstructor

public class RfiSummaryServiceImpl implements RfiSummaryService {

    private final RFIRepository rfiRepository;
    
    private final RfiValidationService rfiValidationService;
    private final RfiLogService rfiLogService;
    private final ValidationPdfGenerationService validationPdfGenerationService;

    @Override

    public List<Map<String, String>> getProjects(

            String userId, boolean isAdmin) {

        return rfiRepository.findSummaryProject(userId, isAdmin)

                .stream()

                .map(row -> {

                    Map<String, String> item = new LinkedHashMap<>();

                    item.put("value", row[0] == null ? "" : row[0].toString());

                    item.put("label", row[1] == null ? "" : row[1].toString());

                    return item;

                })

                .collect(Collectors.toList());

    }

    @Override

    public List<Map<String, String>> getContracts(

            String projectId, String userId, boolean isAdmin) {

        if (projectId == null || projectId.isBlank()) {

            return List.of();

        }

        return rfiRepository.findSummaryContract(

                        projectId, userId, isAdmin)

                .stream()

                .map(row -> {

                    Map<String, String> item = new LinkedHashMap<>();

                    item.put("value", row[0] == null ? "" : row[0].toString());

                    item.put("label", row[1] == null ? "" : row[1].toString());

                    return item;

                })

                .collect(Collectors.toList());

    }

    @Override

    public List<Map<String, String>> getCategories(String projectId, String contractId) {

        if (projectId == null || projectId.isBlank()

                || contractId == null || contractId.isBlank()) {

            return List.of();

        }

        return rfiRepository.findSummaryCategories(projectId, contractId).stream()

            .filter(value -> value != null && !value.isBlank())

            .map(value -> {

                String normalized = value.trim().toUpperCase(Locale.ROOT);

                Map<String, String> option = new LinkedHashMap<>();

                option.put("value", normalized);

                option.put("label", getCategoryLabel(normalized));

                return option;

            })

            .collect(Collectors.toList());

    }

    private String getCategoryLabel(String category) {

        if (category == null) {

            return "";

        }

        switch (category.trim().toUpperCase()) {

            case "WORK":

                return "Work";

            case "QUALITY_OR_SAFETY":

                return "Quality or Safety";

            case "MATERIAL":

                return "Material";

            default:

                return category;

        }

    }

    @Override

    public Map<String, String> getDateRange(

            String projectId,

            String contractId,

            String rfiCategory) {

        Map<String, String> range = new LinkedHashMap<>();

        String project = blankToNull(projectId);

        String contract = blankToNull(contractId);

        String filterCategory = categoryFilter(rfiCategory);

        if (project == null || contract == null) {

            range.put("minDate", "");

            range.put("maxDate", "");

            return range;

        }

        List<Object[]> results = rfiRepository.findSummaryDateRange(

                project,

                contract,

                filterCategory

        );

        Object[] dates = (results != null && !results.isEmpty())

                ? results.get(0)

                : null;

        String minDate = dates != null

                && dates.length > 0

                && dates[0] != null

                ? dates[0].toString()

                : "";

        String maxDate = dates != null

                && dates.length > 1

                && dates[1] != null

                ? dates[1].toString()

                : "";

        range.put("minDate", minDate);

        range.put("maxDate", maxDate);

        return range;

    }

    @Override

    public List<RfiSummaryDTO> getRfiSummaryReport(String projectId, String contractId, String rfiCategory,

                                                   LocalDate dateFrom, LocalDate dateTo) {

        String project = blankToNull(projectId), contract = blankToNull(contractId);

        String filterCategory = categoryFilter(rfiCategory);

        validateDateRange(dateFrom, dateTo);

        List<RfiSummaryProjection> rows = rfiRepository.findRfiSummaryReport(

                project, contract, filterCategory, dateFrom, dateTo);

        List<RfiSummaryDTO> result = new ArrayList<>();

        Map<Long,RfiSummaryDTO> byId = new LinkedHashMap<>();

        for (RfiSummaryProjection p : rows) {

            RfiSummaryDTO d = new RfiSummaryDTO();

            d.setId(p.getId()); d.setRfiNo(p.getRfiNo()); d.setProjectId(p.getProjectId());

            d.setProjectName(p.getProjectName()); d.setContractId(p.getContractId());

            d.setContractName(p.getContractName()); d.setRfiCategory(p.getRfiCategory());

            d.setDateOfSubmission(p.getDateOfSubmission()); d.setDateOfInspection(p.getDateOfInspection());

            d.setActivityDetails(p.getActivityDetails()); d.setMaterials(p.getMaterials());

            d.setStructureType(p.getStructureType()); d.setStructure(p.getStructure());

            d.setComponent(p.getComponent()); d.setElement(p.getElement());

            d.setRfiDescription(p.getRfiDescription());

            d.setChainageFrom(p.getChainageFrom()); d.setChainageTo(p.getChainageTo());

            d.setLayer(p.getLayer());

            d.setRaisedBy(p.getRaisedBy()); d.setInspectedBy(p.getInspectedBy()); d.setVerifiedBy(p.getVerifiedBy());

            d.setValidatedByPM(p.getValidatedByPM()); d.setValidatedByTL(p.getValidatedByTL());

            d.setValidatedBySSE(p.getValidatedBySSE()); d.setValidatedByAXEN(p.getValidatedByAXEN());

            d.setValidatedByDyCE(p.getValidatedByDyCE()); d.setRfiStatus(p.getRfiStatus()); d.setMeasurements(new ArrayList<>());

            byId.put(d.getId(), d); result.add(d);

        }

        if (!result.isEmpty()) {

            List<Long> ids = result.stream().map(RfiSummaryDTO::getId).collect(Collectors.toList());

            for (RfiMeasurementProjection p : rfiRepository.findSummaryMeasurements(ids)) {

                RfiSummaryDTO parent = byId.get(p.getRfiId());

                if (parent == null) continue;

                RfiMeasurementDTO m = new RfiMeasurementDTO();

                m.setMeasurementType(p.getMeasurementType()); m.setLength(p.getLength());

                m.setBreadth(p.getBreadth()); m.setHeight(p.getHeight()); m.setNoOfItems(p.getNoOfItems());

                m.setWeight(p.getWeight()); m.setUnits(p.getUnits()); m.setTotalQty(p.getTotalQty());

                m.setActivityName(p.getActivityName());

                m.setComponent(p.getComponent()); m.setElement(p.getElement());

                parent.getMeasurements().add(m);

            }

        }

        return result;

    }

    @Override

    public byte[] generateExcelReport(String projectId, String contractId, String rfiCategory,

                                     LocalDate dateFrom, LocalDate dateTo) {

        String category = selectedCategory(rfiCategory);

        validateDateRange(dateFrom, dateTo);

        List<RfiSummaryDTO> data = getRfiSummaryReport(projectId, contractId, category, dateFrom, dateTo);

        // Stop Excel generation if no RFIs match the selected filters.

        if (data == null || data.isEmpty()) {

            throw new ResponseStatusException(

                    HttpStatus.NOT_FOUND,

                    "No RFIs found for the selected date range. Please try selecting a different date range."

            );

        }

        List<String> cols = columns(category);

        try (Workbook wb = new XSSFWorkbook(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {

            Sheet sheet = wb.createSheet("RFI Summary");

            CellStyle titleStyle = titleStyle(wb), head = headerStyle(wb), tableHead = tableHeaderStyle(wb), body = bodyStyle(wb);

            Row title = sheet.createRow(0);

            title.setHeightInPoints(26);

            Cell tc = title.createCell(0);

            tc.setCellValue("RFI SUMMARY REPORT - " + category);

            tc.setCellStyle(titleStyle);

            if (cols.size() > 1) {

                sheet.addMergedRegion(new CellRangeAddress(0, 0, 0, cols.size() - 1));

            }

            // Display the selected project and contract once, above the table headers.

            String projectName = "";

            if (projectId != null && !projectId.isBlank()) {

                for (Object[] projectRow : rfiRepository.findSummaryProjects()) {

                    if (projectRow[0] != null && projectId.equals(projectRow[0].toString())) {

                        projectName = projectRow[1] == null ? "" : projectRow[1].toString();

                        break;

                    }

                }

            }

            String contractName = "";

            if (projectId != null && !projectId.isBlank()

                    && contractId != null && !contractId.isBlank()) {

                for (Object[] contractRow : rfiRepository.findSummaryContracts(projectId)) {

                    if (contractRow[0] != null && contractId.equals(contractRow[0].toString())) {

                        contractName = contractRow[1] == null ? "" : contractRow[1].toString();

                        break;

                    }

                }

            }

            Row projectRow = sheet.createRow(1);

            Cell projectCell = projectRow.createCell(0);

            projectCell.setCellValue("Project Name : " + projectName);

            projectCell.setCellStyle(head);

            if (cols.size() > 1) {

                sheet.addMergedRegion(new CellRangeAddress(1, 1, 0, cols.size() - 1));

            }

            Row contractRow = sheet.createRow(2);

            Cell contractCell = contractRow.createCell(0);

            contractCell.setCellValue("Contract Name : " + contractName);

            contractCell.setCellStyle(head);

            if (cols.size() > 1) {

                sheet.addMergedRegion(new CellRangeAddress(2, 2, 0, cols.size() - 1));

            }

            // Two-level table header. Standalone headings span both rows;

            // Chainage, Validated By, and Measurement Details use grouped headings.

            Row groupHeader = sheet.createRow(3);

            Row subHeader = sheet.createRow(4);

            groupHeader.setHeightInPoints(24);

            subHeader.setHeightInPoints(30);

            Set<Integer> groupedColumns = new HashSet<>();

            // Chainage: merged group heading with From / To subheadings.

            int chainageFrom = cols.indexOf("Chainage From");

            int chainageTo = cols.indexOf("Chainage To");

            if (chainageFrom >= 0 && chainageTo == chainageFrom + 1) {

                createHeaderCell(groupHeader, chainageFrom, "Chainage", tableHead);

                createHeaderCell(groupHeader, chainageTo, "", tableHead);

                sheet.addMergedRegion(new CellRangeAddress(3, 3, chainageFrom, chainageTo));

                createHeaderCell(subHeader, chainageFrom, "From", tableHead);

                createHeaderCell(subHeader, chainageTo, "To", tableHead);

                groupedColumns.add(chainageFrom);

                groupedColumns.add(chainageTo);

            }

            // Validated By: merged group heading with five authority subheadings.

            String[] validatorColumns = {"Validated By PM", "Validated By TL", "Validated By SSE", "Validated By AXEN", "Validated By Dy. CE"};

            int validatorStart = cols.indexOf(validatorColumns[0]);

            boolean validatorsContiguous = validatorStart >= 0;

            for (int j = 0; j < validatorColumns.length; j++) {

                if (validatorStart < 0 || validatorStart + j >= cols.size()

                        || !validatorColumns[j].equals(cols.get(validatorStart + j))) {

                    validatorsContiguous = false;

                    break;

                }

            }

            if (validatorsContiguous) {

                createHeaderCell(groupHeader, validatorStart, "Validated By", tableHead);

                for (int j = 1; j < validatorColumns.length; j++) createHeaderCell(groupHeader, validatorStart + j, "", tableHead);

                sheet.addMergedRegion(new CellRangeAddress(3, 3, validatorStart, validatorStart + validatorColumns.length - 1));

                String[] validatorLabels = {"PM", "TL", "SSE", "AXEN", "Dy. CE"};

                for (int j = 0; j < validatorColumns.length; j++) {

                    createHeaderCell(subHeader, validatorStart + j, validatorLabels[j], tableHead);

                    groupedColumns.add(validatorStart + j);

                }

            }

            // Measurement Details: group the measurement-specific columns through Total Qty.

            int measurementStart = -1;

            for (String candidate : List.of("Activity", "Material", "Structure (Measurement)", "Measurement Type")) {

                int idx = cols.indexOf(candidate);

                if (idx >= 0 && (measurementStart < 0 || idx < measurementStart)) measurementStart = idx;

            }

            int totalQtyIndex = cols.indexOf("Total Qty");

            if (measurementStart >= 0 && totalQtyIndex >= measurementStart) {

                createHeaderCell(groupHeader, measurementStart, "Measurement Details", tableHead);

                for (int i = measurementStart + 1; i <= totalQtyIndex; i++) createHeaderCell(groupHeader, i, "", tableHead);

                if (totalQtyIndex > measurementStart) {

                    sheet.addMergedRegion(new CellRangeAddress(3, 3, measurementStart, totalQtyIndex));

                }

                for (int i = measurementStart; i <= totalQtyIndex; i++) {

                    createHeaderCell(subHeader, i, cols.get(i), tableHead);

                    groupedColumns.add(i);

                }

            }

            // All other headings are vertically merged across both header rows.

            for (int i = 0; i < cols.size(); i++) {

                if (groupedColumns.contains(i)) continue;

                createHeaderCell(groupHeader, i, cols.get(i), tableHead);

                createHeaderCell(subHeader, i, "", tableHead);

                sheet.addMergedRegion(new CellRangeAddress(3, 4, i, i));

            }

            int ri = 5, serial = 1;

            for (RfiSummaryDTO r : data) {

                List<RfiMeasurementDTO> ms = r.getMeasurements();

                if (ms == null || ms.isEmpty()) {

                    write(sheet.createRow(ri++), cols, r, null, serial++, category, body);

                } else {

                    for (RfiMeasurementDTO m : ms) {

                        // Give every exported measurement row its own serial number.

                        write(sheet.createRow(ri++), cols, r, m, serial++, category, body);

                    }

                }

            }

            sheet.createFreezePane(0, 5);

            sheet.setAutoFilter(new CellRangeAddress(4, Math.max(4, ri - 1), 0, cols.size() - 1));

            for(int i=0;i<cols.size();i++){sheet.autoSizeColumn(i);sheet.setColumnWidth(i,Math.min(sheet.getColumnWidth(i)+512,15000));}

            wb.write(out); return out.toByteArray();

        } catch(IOException e) { throw new IllegalStateException("Failed to generate RFI Summary Excel file",e); }

    }


    @Override
    public byte[] generatePdfReport(
            String projectId,
            String contractId,
            String rfiCategory,
            LocalDate dateFrom,
            LocalDate dateTo) throws IOException {

        String category = selectedCategory(rfiCategory);
        validateDateRange(dateFrom, dateTo);

        List<RfiSummaryDTO> data = getRfiSummaryReport(
                projectId, contractId, category, dateFrom, dateTo);

        if (data == null || data.isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "No RFIs found for the selected date range. Please try selecting a different date range."
            );
        }

        List<String> cols = columns(category);

        try (ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Document document = new Document(PageSize.A3.rotate(), 20, 20, 25, 25);
            PdfWriter.getInstance(document, out);
            document.open();

            try {
                com.lowagie.text.Font titleFont =
                        new com.lowagie.text.Font(
                                com.lowagie.text.Font.HELVETICA,
                                15,
                                com.lowagie.text.Font.BOLD);

                com.lowagie.text.Font infoFont =
                        new com.lowagie.text.Font(
                                com.lowagie.text.Font.HELVETICA,
                                9,
                                com.lowagie.text.Font.BOLD);

                com.lowagie.text.Font headerFont =
                        new com.lowagie.text.Font(
                                com.lowagie.text.Font.HELVETICA,
                                7,
                                com.lowagie.text.Font.BOLD);

                com.lowagie.text.Font bodyFont =
                        new com.lowagie.text.Font(
                                com.lowagie.text.Font.HELVETICA,
                                6,
                                com.lowagie.text.Font.NORMAL);

                Paragraph title = new Paragraph(
                        "RFI SUMMARY REPORT - " + category, titleFont);
                title.setAlignment(Element.ALIGN_CENTER);
                title.setSpacingAfter(12);
                document.add(title);

                String projectName = "";
                if (projectId != null && !projectId.isBlank()) {
                    for (Object[] row : rfiRepository.findSummaryProjects()) {
                        if (row[0] != null && projectId.equals(row[0].toString())) {
                            projectName = row[1] == null ? "" : row[1].toString();
                            break;
                        }
                    }
                }

                String contractName = "";
                if (projectId != null && !projectId.isBlank()
                        && contractId != null && !contractId.isBlank()) {
                    for (Object[] row : rfiRepository.findSummaryContracts(projectId)) {
                        if (row[0] != null && contractId.equals(row[0].toString())) {
                            contractName = row[1] == null ? "" : row[1].toString();
                            break;
                        }
                    }
                }

                Paragraph projectInfo = new Paragraph(
                        "Project Name : " + projectName, infoFont);
                projectInfo.setSpacingAfter(4);
                document.add(projectInfo);

                Paragraph contractInfo = new Paragraph(
                        "Contract Name : " + contractName, infoFont);
                contractInfo.setSpacingAfter(10);
                document.add(contractInfo);

                PdfPTable table = new PdfPTable(cols.size());
                table.setWidthPercentage(100);
                table.setHeaderRows(1);
                table.setSplitRows(true);

                float[] widths = new float[cols.size()];
                for (int i = 0; i < cols.size(); i++) {
                    String col = cols.get(i);
                    if ("RFI Description".equals(col)
                            || "Activity Details".equals(col)
                            || "Materials".equals(col)
                            || "Structure".equals(col)) {
                        widths[i] = 3.0f;
                    } else if ("Structure Type".equals(col)
                            || "Component".equals(col)
                            || "Element".equals(col)) {
                        widths[i] = 2.0f;
                    } else if (col.startsWith("Validated By")) {
                        widths[i] = 1.8f;
                    } else {
                        widths[i] = 1.3f;
                    }
                }
                table.setWidths(widths);

                for (String col : cols) {
                    PdfPCell cell = new PdfPCell(new Phrase(col, headerFont));
                    cell.setHorizontalAlignment(Element.ALIGN_CENTER);
                    cell.setVerticalAlignment(Element.ALIGN_MIDDLE);
                    cell.setBackgroundColor(new java.awt.Color(245, 245, 245));
                    cell.setPadding(4);
                    cell.setNoWrap(false);
                    table.addCell(cell);
                }

                int serial = 1;
                for (RfiSummaryDTO r : data) {
                    List<RfiMeasurementDTO> measurements = r.getMeasurements();

                    if (measurements == null || measurements.isEmpty()) {
                        addPdfDataRow(table, cols, r, null, serial++, category, bodyFont);
                    } else {
                        for (RfiMeasurementDTO m : measurements) {
                            addPdfDataRow(table, cols, r, m, serial++, category, bodyFont);
                        }
                    }
                }

                document.add(table);
            } finally {
                document.close();
            }

            // Append only the first page of each individual RFI PDF.
            byte[] summaryPdfBytes = out.toByteArray();

            return appendRfiFirstPages(summaryPdfBytes, data);
        } catch (com.lowagie.text.DocumentException e) {
            throw new IllegalStateException(
                    "Failed to generate RFI Summary PDF file", e);
        }
    }
    

    private byte[] appendRfiFirstPages(
            byte[] summaryPdfBytes,
            List<RfiSummaryDTO> data) throws IOException {

        final float DPI = 180f;

        try (PDDocument summaryDocument = Loader.loadPDF(summaryPdfBytes);
             ByteArrayOutputStream output = new ByteArrayOutputStream()) {

            for (RfiSummaryDTO rfi : data) {

                if (rfi.getId() == null) {
                    continue;
                }

                Long rfiId = rfi.getId();

                RFI rfiEntity = rfiRepository.findById(rfiId).orElse(null);

                if (rfiEntity == null) {
                    System.err.println("RFI not found: " + rfiId);
                    continue;
                }

                String txnId = rfiEntity.getTxn_id();

                if (txnId == null || txnId.isBlank()) {
                    System.err.println(
                            "Transaction ID not found for RFI: " + rfiId);
                    continue;
                }

                File actualRfiPdf =
                        rfiLogService.getSignedPdfByTxnId(txnId);

                if (actualRfiPdf == null || !actualRfiPdf.isFile()) {
                    System.err.println(
                            "Signed PDF not found for RFI: " + rfiId
                                    + ", txnId: " + txnId);
                    continue;
                }

                System.out.println("Processing signed RFI PDF: "
                        + actualRfiPdf.getAbsolutePath());

                try (PDDocument actualDocument =
                             Loader.loadPDF(actualRfiPdf)) {

                    if (actualDocument.getNumberOfPages() == 0) {
                        System.err.println(
                                "No pages in PDF for RFI: " + rfiId);
                        continue;
                    }

                    // Render the original first page, including visible
                    // signature annotation appearances.
                    org.apache.pdfbox.rendering.PDFRenderer renderer =
                            new org.apache.pdfbox.rendering.PDFRenderer(
                                    actualDocument);

                    java.awt.image.BufferedImage image =
                            renderer.renderImageWithDPI(
                                    0,
                                    DPI,
                                    org.apache.pdfbox.rendering.ImageType.RGB
                            );

                    // Convert the rendered page into an image inside
                    // the summary PDF.
                    org.apache.pdfbox.pdmodel.graphics.image.PDImageXObject pdfImage =
                            org.apache.pdfbox.pdmodel.graphics.image.LosslessFactory
                                    .createFromImage(summaryDocument, image);

                    // Calculate page dimensions from the rendered image.
                    float pageWidth = image.getWidth() * 72f / DPI;
                    float pageHeight = image.getHeight() * 72f / DPI;

                    PDPage signaturePage = new PDPage(
                            new org.apache.pdfbox.pdmodel.common.PDRectangle(
                                    pageWidth,
                                    pageHeight
                            )
                    );

                    summaryDocument.addPage(signaturePage);

                    try (org.apache.pdfbox.pdmodel.PDPageContentStream contentStream =
                                 new org.apache.pdfbox.pdmodel.PDPageContentStream(
                                         summaryDocument,
                                         signaturePage)) {

                        contentStream.drawImage(
                                pdfImage,
                                0,
                                0,
                                pageWidth,
                                pageHeight
                        );
                    }

                    System.out.println(
                            "Signed RFI first page appended successfully. "
                                    + "RFI ID: " + rfiId
                                    + ", Transaction ID: " + txnId
                                    + ", Image size: "
                                    + image.getWidth() + " x "
                                    + image.getHeight()
                    );

                    image.flush();
                }
            }

            summaryDocument.save(output);

            return output.toByteArray();
        }
    }


    private void addPdfDataRow(
            PdfPTable table,
            List<String> cols,
            RfiSummaryDTO r,
            RfiMeasurementDTO m,
            Integer serial,
            String cat,
            com.lowagie.text.Font font) {

        Map<String, Object> values = new HashMap<>();

        values.put("S. No.", serial == null ? "" : serial);
        values.put("RFI Category", r.getRfiCategory());
        values.put("RFI No", r.getRfiNo());
        values.put("Date of Submission", r.getDateOfSubmission());
        values.put("Date of Inspection", r.getDateOfInspection());

        String activityDetails = r.getActivityDetails();
        String measurementActivity = m == null ? null : m.getActivityName();

        if ("WORK".equalsIgnoreCase(cat)
                || ("ALL".equalsIgnoreCase(cat)
                && "WORK".equalsIgnoreCase(r.getRfiCategory()))) {
            if (measurementActivity != null && !measurementActivity.isBlank()) {
                activityDetails = measurementActivity.trim();
            } else if (activityDetails == null || activityDetails.isBlank()) {
                activityDetails = measurementActivity;
            }
        }

        values.put("Activity Details", activityDetails);
        values.put("Materials", r.getMaterials());
        values.put("Structure Type", r.getStructureType());
        values.put("Structure", r.getStructure());
        values.put("Component", workRowValue(m == null ? null : m.getComponent(), r.getComponent(), cat, r));
        values.put("Element", workRowValue(m == null ? null : m.getElement(), r.getElement(), cat, r));
        values.put("Layer", layerValue(cat, r));
        values.put("RFI Description", r.getRfiDescription());
        values.put("Chainage From", r.getChainageFrom());
        values.put("Chainage To", r.getChainageTo());
        values.put("Raised By", r.getRaisedBy());
        values.put("Inspected By", r.getInspectedBy());
        values.put("Verified By", r.getVerifiedBy());
        values.put("Validated By PM", r.getValidatedByPM());
        values.put("Validated By TL", r.getValidatedByTL());
        values.put("Validated By SSE", r.getValidatedBySSE());
        values.put("Validated By AXEN", r.getValidatedByAXEN());
        values.put("Validated By Dy. CE", r.getValidatedByDyCE());
        values.put("RFI Status", r.getRfiStatus());

        String rfiCat = r.getRfiCategory() == null
                ? "" : r.getRfiCategory().toUpperCase(Locale.ROOT);

        values.put("Activity",
                "WORK".equals(cat) || ("ALL".equals(cat) && "WORK".equals(rfiCat))
                        ? (m == null ? null : m.getActivityName()) : null);

        values.put("Material",
                "MATERIAL".equals(cat) || ("ALL".equals(cat) && "MATERIAL".equals(rfiCat))
                        ? r.getMaterials() : null);

        values.put("Structure (Measurement)",
                "QUALITY_OR_SAFETY".equals(cat)
                        || ("ALL".equals(cat) && "QUALITY_OR_SAFETY".equals(rfiCat))
                        ? r.getStructure() : null);

        values.put("Measurement Type", m == null ? null : m.getMeasurementType());
        values.put("Unit", m == null ? null : m.getUnits());
        values.put("Length", m == null ? null : m.getLength());
        values.put("Breadth", m == null ? null : m.getBreadth());
        values.put("Height", m == null ? null : m.getHeight());
        values.put("Nos.", m == null ? null : m.getNoOfItems());
        values.put("Weight", m == null ? null : m.getWeight());
        values.put("Total Qty", m == null ? null : m.getTotalQty());

        for (String col : cols) {
            Object value = values.get(col);
            String text = value == null ? "" : value.toString();

            PdfPCell cell = new PdfPCell(new Phrase(text, font));
            cell.setVerticalAlignment(Element.ALIGN_TOP);
            cell.setHorizontalAlignment(Element.ALIGN_LEFT);
            cell.setPadding(3);
            cell.setNoWrap(false);
            table.addCell(cell);
        }
    }

    private List<String> columns(String cat) {

        List<String> c = new ArrayList<>(List.of("S. No."));

        if ("ALL".equals(cat)) c.add("RFI Category");

        c.addAll(List.of("RFI No","Date of Submission","Date of Inspection"));

        if ("WORK".equals(cat)) c.addAll(List.of("Structure Type","Structure","Component","Element","Activity Details","RFI Description","Chainage From","Chainage To","Layer","Raised By","Inspected By","Verified By","Validated By PM","Validated By TL","Validated By SSE","Validated By AXEN","Validated By Dy. CE","Activity","Measurement Type","Unit","Length","Breadth","Height","Nos.","Weight","Total Qty"));

        else if ("MATERIAL".equals(cat)) c.addAll(List.of("Materials","RFI Description","Raised By","Inspected By","Verified By","Validated By PM","Validated By TL","Validated By SSE","Validated By AXEN","Validated By Dy. CE","Material","Measurement Type","Unit","Length","Breadth","Height","Nos.","Weight","Total Qty"));

        else if ("QUALITY_OR_SAFETY".equals(cat)) c.addAll(List.of("Structure Type","Structure","RFI Description","Raised By","Inspected By","Verified By","Validated By PM","Validated By TL","Validated By SSE","Validated By AXEN","Validated By Dy. CE","Structure (Measurement)","Measurement Type","Unit","Length","Breadth","Height","Nos.","Weight","Total Qty"));

        else c.addAll(List.of("Structure Type","Structure","Component","Element","Activity Details","Materials","RFI Description","Chainage From","Chainage To","Layer","Raised By","Inspected By","Verified By","Validated By PM","Validated By TL","Validated By SSE","Validated By AXEN","Validated By Dy. CE","Activity","Material","Structure (Measurement)","Measurement Type","Unit","Length","Breadth","Height","Nos.","Weight","Total Qty"));

        c.add("RFI Status");
        return c;

    }

    // Component / Element belong to WORK RFIs only. Prefer the value saved on this
    // measurement row; fall back to the RFI-level value when the row has none.
    private String workRowValue(String measurementValue, String rfiValue, String cat, RfiSummaryDTO r) {

        boolean work = "WORK".equalsIgnoreCase(cat)
                || ("ALL".equalsIgnoreCase(cat) && "WORK".equalsIgnoreCase(r.getRfiCategory()));

        if (!work) return null;

        if (measurementValue != null && !measurementValue.isBlank()) return measurementValue.trim();

        return rfiValue;

    }

    // Layer applies only to WORK RFIs whose structure type is Earthwork or Blanketing.
    private String layerValue(String cat, RfiSummaryDTO r) {

        boolean work = "WORK".equalsIgnoreCase(cat)
                || ("ALL".equalsIgnoreCase(cat) && "WORK".equalsIgnoreCase(r.getRfiCategory()));

        if (!work || r.getStructureType() == null) return "";

        String structureType = r.getStructureType()
                .replaceAll("\\s+", "")
                .toLowerCase(Locale.ROOT);

        if (!"earthwork".equals(structureType) && !"blanketing".equals(structureType)) return "";

        return r.getLayer() == null ? "" : r.getLayer();

    }

    private void createHeaderCell(Row row, int columnIndex, String value, CellStyle style) {

        Cell cell = row.getCell(columnIndex);

        if (cell == null) cell = row.createCell(columnIndex);

        cell.setCellValue(value == null ? "" : value);

        cell.setCellStyle(style);

    }

    private void write(Row row, List<String> cols, RfiSummaryDTO r, RfiMeasurementDTO m,

                       Integer serial, String cat, CellStyle style) {

        Map<String,Object> v = new HashMap<>();

        v.put("S. No.", serial == null ? "" : serial); v.put("RFI Category", r.getRfiCategory());

        v.put("RFI No",r.getRfiNo()); v.put("Date of Submission",r.getDateOfSubmission());

        v.put("Date of Inspection",r.getDateOfInspection());

        // For WORK reports, align Activity Details with the activity for this

        // measurement row. Fall back to the measurement activity when the

        // RFI-level Activity Details field is empty.

        String activityDetails = r.getActivityDetails();

        String measurementActivity = m == null ? null : m.getActivityName();

        if ("WORK".equalsIgnoreCase(cat)

                || ("ALL".equalsIgnoreCase(cat) && "WORK".equalsIgnoreCase(r.getRfiCategory()))) {

            if (measurementActivity != null && !measurementActivity.isBlank()) {

                activityDetails = measurementActivity.trim();

            } else if (activityDetails == null || activityDetails.isBlank()) {

                activityDetails = measurementActivity;

            }

        }

        v.put("Activity Details", activityDetails);

        v.put("Materials",r.getMaterials()); v.put("Structure Type",r.getStructureType()); v.put("Structure",r.getStructure());

        v.put("Component",workRowValue(m==null?null:m.getComponent(), r.getComponent(), cat, r));

        v.put("Element",workRowValue(m==null?null:m.getElement(), r.getElement(), cat, r));

        v.put("Layer", layerValue(cat, r));

        v.put("RFI Description",r.getRfiDescription());

        v.put("Chainage From",r.getChainageFrom()); v.put("Chainage To",r.getChainageTo());

        v.put("Raised By",r.getRaisedBy());

        v.put("Inspected By",r.getInspectedBy()); v.put("Verified By",r.getVerifiedBy());

        v.put("Validated By PM",r.getValidatedByPM()); v.put("Validated By TL",r.getValidatedByTL());

        v.put("Validated By SSE",r.getValidatedBySSE()); v.put("Validated By AXEN",r.getValidatedByAXEN());

        v.put("Validated By Dy. CE",r.getValidatedByDyCE());
        v.put("RFI Status", r.getRfiStatus());

        String rc = r.getRfiCategory()==null ? "" : r.getRfiCategory().toUpperCase(Locale.ROOT);

        v.put("Activity", "WORK".equals(cat) || ("ALL".equals(cat) && "WORK".equals(rc)) ? (m==null?null:m.getActivityName()) : null);

        v.put("Material", "MATERIAL".equals(cat) || ("ALL".equals(cat) && "MATERIAL".equals(rc)) ? r.getMaterials() : null);

        v.put("Structure (Measurement)", "QUALITY_OR_SAFETY".equals(cat) || ("ALL".equals(cat) && "QUALITY_OR_SAFETY".equals(rc)) ? r.getStructure() : null);

        v.put("Measurement Type",m==null?null:m.getMeasurementType()); v.put("Unit",m==null?null:m.getUnits());

        v.put("Length",m==null?null:m.getLength()); v.put("Breadth",m==null?null:m.getBreadth());

        v.put("Height",m==null?null:m.getHeight()); v.put("Nos.",m==null?null:m.getNoOfItems());

        v.put("Weight",m==null?null:m.getWeight()); v.put("Total Qty",m==null?null:m.getTotalQty());

        for(int i=0;i<cols.size();i++){Cell cell=row.createCell(i);Object x=v.get(cols.get(i));if(x instanceof Number)cell.setCellValue(((Number)x).doubleValue());else cell.setCellValue(x==null?"":x.toString());cell.setCellStyle(style);}

    }

    // Neutral grey title styling for a professional report.

    private CellStyle titleStyle(Workbook wb) {

        CellStyle s = wb.createCellStyle();

        Font f = wb.createFont();

        f.setBold(true);

        f.setFontHeightInPoints((short) 14);

        f.setColor(IndexedColors.BLACK.getIndex());

        s.setFont(f);

        s.setFillForegroundColor(IndexedColors.GREY_25_PERCENT.getIndex());

        s.setFillPattern(FillPatternType.SOLID_FOREGROUND);

        s.setAlignment(HorizontalAlignment.CENTER);

        s.setVerticalAlignment(VerticalAlignment.CENTER);

        s.setWrapText(true);

        s.setBorderBottom(BorderStyle.THIN);

        return s;

    }

    // Neutral grey styling for project, contract, and table heading rows.

    private CellStyle headerStyle(Workbook wb) {

        CellStyle s = wb.createCellStyle();

        Font f = wb.createFont();

        f.setBold(true);

        f.setColor(IndexedColors.BLACK.getIndex());

        s.setFont(f);

        s.setFillForegroundColor(IndexedColors.GREY_25_PERCENT.getIndex());

        s.setFillPattern(FillPatternType.SOLID_FOREGROUND);

        s.setAlignment(HorizontalAlignment.CENTER);

        s.setVerticalAlignment(VerticalAlignment.CENTER);

        s.setWrapText(true);

        s.setBorderBottom(BorderStyle.THIN);

        return s;

    }

    // Very light grey for the two table-header rows, subtler than the report title

    // and project/contract information rows.

    private CellStyle tableHeaderStyle(Workbook wb) {

        CellStyle s = wb.createCellStyle();

        Font f = wb.createFont();

        f.setBold(true);

        f.setColor(IndexedColors.BLACK.getIndex());

        s.setFont(f);

        if (wb instanceof XSSFWorkbook) {

            XSSFCellStyle xs = (XSSFCellStyle) s;

            xs.setFillForegroundColor(new XSSFColor(new byte[] {(byte) 245, (byte) 245, (byte) 245}, new DefaultIndexedColorMap()));

        } else {

            s.setFillForegroundColor(IndexedColors.GREY_25_PERCENT.getIndex());

        }

        s.setFillPattern(FillPatternType.SOLID_FOREGROUND);

        s.setAlignment(HorizontalAlignment.CENTER);

        s.setVerticalAlignment(VerticalAlignment.CENTER);

        s.setWrapText(true);

        s.setBorderBottom(BorderStyle.THIN);

        return s;

    }

    private CellStyle bodyStyle(Workbook wb){CellStyle s=wb.createCellStyle();s.setVerticalAlignment(VerticalAlignment.TOP);s.setWrapText(true);s.setBorderBottom(BorderStyle.HAIR);return s;}

    private void validateDateRange(LocalDate dateFrom, LocalDate dateTo) {

        if (dateFrom != null && dateTo != null && dateFrom.isAfter(dateTo)) {

            throw new IllegalArgumentException("From Date cannot be later than To Date.");

        }

    }

    private String selectedCategory(String v){String c=blankToNull(v);if(c==null||"ALL".equalsIgnoreCase(c))return "ALL";c=c.toUpperCase(Locale.ROOT);if(!List.of("WORK","MATERIAL","QUALITY_OR_SAFETY").contains(c))throw new IllegalArgumentException("Unsupported RFI category: "+v);return c;}

    private String categoryFilter(String v){String c=selectedCategory(v);return "ALL".equals(c)?null:c;}

    private String blankToNull(String v){return v==null||v.trim().isEmpty()?null:v.trim();}

}
