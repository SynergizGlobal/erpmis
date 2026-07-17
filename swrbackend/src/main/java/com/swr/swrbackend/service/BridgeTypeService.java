package com.swr.swrbackend.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.swr.swrbackend.DTO.BridgeExcelRequest;
import com.swr.swrbackend.DTO.PierRow;
import com.swr.swrbackend.DTO.SpanRow;
import com.swr.swrbackend.repo.BridgeTypeRepository;

import java.util.List;
import java.util.Map;
import org.apache.poi.ss.usermodel.*;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.stereotype.Service;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.UncheckedIOException;
@Service
public class BridgeTypeService {

    @Autowired
    private BridgeTypeRepository bridgeTypeRepository;

    /**
     * Keyword filters per Structure Type — these narrow which structure_name
     * rows are even worth parsing for a "(bridge type)" suffix, since plenty
     * of structures won't have parentheses-encoded type info at all, and we
     * don't want every Structure Type pulling from every other type's naming
     * patterns.
     *
     * Extend this map as more naming conventions are discovered in the data.
     */
    private static final Map<String, List<String>> KEYWORDS_BY_STRUCTURE_TYPE = Map.of(
            "Minor Bridge", List.of("Box", "SLAB", "PSC"),
            "Major Bridge", List.of("PSC", "OWG", "Girder", "Composite"),
            "ROB", List.of("Composite", "Girder"),
            "RUB", List.of("Box", "SLAB"),
            "Flyover", List.of("Viaduct")
    );

    public List<String> getBridgeTypesForStructureType(String structureTypeFk) {
        if (structureTypeFk == null || structureTypeFk.trim().isEmpty()) {
            throw new IllegalArgumentException("Structure type is required");
        }
        List<String> keywords = KEYWORDS_BY_STRUCTURE_TYPE.get(structureTypeFk);
        if (keywords == null) {
            // Unknown/unmapped structure type — return empty rather than
            // guessing, so the frontend can show "no data yet" instead of
            // a misleading list.
            return List.of();
        }
        return bridgeTypeRepository.findDistinctBridgeTypes(structureTypeFk, keywords);
    }
    
    
    public List<Map<String, Object>> getAllBridgeTypes() {
        return bridgeTypeRepository.findAllBridgeTypes();
    }
    

    public List<String> getSpanLabelsForStructure(String structureTypeFk, String structureNameLike) {
        if (structureTypeFk == null || structureNameLike == null) {
            throw new IllegalArgumentException("Structure type and structure name filter are required");
        }
        return bridgeTypeRepository.findDistinctSpanLabels(structureTypeFk, structureNameLike);
    }
    
    
    public byte[] generateExcel(BridgeExcelRequest request) {
        try (Workbook workbook = new XSSFWorkbook();
             ByteArrayOutputStream out = new ByteArrayOutputStream()) {

            CellStyle headerStyle = createHeaderStyle(workbook);

            buildStructureSheet(workbook, headerStyle, request);
            buildPierSheet(workbook, headerStyle, request);
            buildSpanSheet(workbook, headerStyle, request);

            workbook.write(out);
            return out.toByteArray();

        } catch (IOException e) {
            throw new UncheckedIOException("Failed to generate Excel file", e);
        }
    }

    // ── Sheet 1: Structure / Bridge Summary ────────────────────────────────
    private void buildStructureSheet(Workbook workbook, CellStyle headerStyle, BridgeExcelRequest req) {
        Sheet sheet = workbook.createSheet("Structure List");

        String[] headers = {
                "Project", "Contract", "Structure Type", "Bridge Type",
                "Bridge Number", "No Of Piers", "Cost", "Bridge Details"
        };

        Row headerRow = sheet.createRow(0);
        for (int i = 0; i < headers.length; i++) {
            Cell cell = headerRow.createCell(i);
            cell.setCellValue(headers[i]);
            cell.setCellStyle(headerStyle);
        }

        Row dataRow = sheet.createRow(1);
        dataRow.createCell(0).setCellValue(nullSafe(req.getProject()));
        dataRow.createCell(1).setCellValue(nullSafe(req.getContract()));
        dataRow.createCell(2).setCellValue(nullSafe(req.getStructureType()));
        dataRow.createCell(3).setCellValue(nullSafe(req.getBridgeType()));
        dataRow.createCell(4).setCellValue(nullSafe(req.getBridgeNumber()));
        dataRow.createCell(5).setCellValue(req.getNoOfPiers() != null ? req.getNoOfPiers() : 0);
        dataRow.createCell(6).setCellValue(nullSafe(req.getCost()));
        dataRow.createCell(7).setCellValue(nullSafe(req.getBridgeDetails()));

        autoSizeColumns(sheet, headers.length);
    }

    // ── Sheet 2: Pier Data ──────────────────────────────────────────────────
    private void buildPierSheet(Workbook workbook, CellStyle headerStyle, BridgeExcelRequest req) {
        Sheet sheet = workbook.createSheet("Pier Data");

        String[] headers = { "Pier", "Foundation Type", "No Of Piles", "No Of Lifts" };

        Row headerRow = sheet.createRow(0);
        for (int i = 0; i < headers.length; i++) {
            Cell cell = headerRow.createCell(i);
            cell.setCellValue(headers[i]);
            cell.setCellStyle(headerStyle);
        }

        if (req.getBridgePiers() != null) {
            int rowIdx = 1;
            for (PierRow pier : req.getBridgePiers()) {
                Row row = sheet.createRow(rowIdx++);
                row.createCell(0).setCellValue(nullSafe(pier.getName()));
                row.createCell(1).setCellValue(nullSafe(pier.getFoundation()));
                row.createCell(2).setCellValue(nullSafe(pier.getPiles()));
                row.createCell(3).setCellValue(nullSafe(pier.getLifts()));
            }
        }

        autoSizeColumns(sheet, headers.length);
    }

    // ── Sheet 3: Span Data ──────────────────────────────────────────────────
    private void buildSpanSheet(Workbook workbook, CellStyle headerStyle, BridgeExcelRequest req) {
        Sheet sheet = workbook.createSheet("Span Data");

        String[] headers = { "Span", "Type Of Span", "No Of Girders" };

        Row headerRow = sheet.createRow(0);
        for (int i = 0; i < headers.length; i++) {
            Cell cell = headerRow.createCell(i);
            cell.setCellValue(headers[i]);
            cell.setCellStyle(headerStyle);
        }

        if (req.getBridgeSpans() != null) {
            int rowIdx = 1;
            for (SpanRow span : req.getBridgeSpans()) {
                Row row = sheet.createRow(rowIdx++);
                row.createCell(0).setCellValue(nullSafe(span.getSpan()));
                row.createCell(1).setCellValue(nullSafe(span.getType()));
                row.createCell(2).setCellValue(nullSafe(span.getGirders()));
            }
        }

        autoSizeColumns(sheet, headers.length);
    }

    private CellStyle createHeaderStyle(Workbook workbook) {
        CellStyle style = workbook.createCellStyle();
        Font font = workbook.createFont();
        font.setBold(true);
        font.setColor(IndexedColors.WHITE.getIndex());
        style.setFont(font);
        style.setFillForegroundColor(IndexedColors.BLUE_GREY.getIndex());
        style.setFillPattern(FillPatternType.SOLID_FOREGROUND);
        return style;
    }

    private void autoSizeColumns(Sheet sheet, int columnCount) {
        for (int i = 0; i < columnCount; i++) {
            sheet.autoSizeColumn(i);
        }
    }

    private String nullSafe(String value) {
        return value != null ? value : "";
    }
}
