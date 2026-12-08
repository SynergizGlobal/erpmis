package com.er.erbackend.extract_pdf;

import com.er.erbackend.DTO.ScheduleGRow;
import org.apache.poi.ss.usermodel.Cell;
import org.apache.poi.ss.usermodel.CellType;
import org.apache.poi.ss.usermodel.DataFormatter;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.usermodel.Workbook;
import org.apache.poi.ss.usermodel.WorkbookFactory;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.io.InputStream;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/**
 * Reads Schedule G rows from the "Schedule G" sheet of the data-structure template:
 * Id | Project Id | Contract Id | BOQ Item | Schedule Weight | Department | Dept. Weight | Item Category |
 * Item Category Applicable | Item Sub-Category | Item Weight | Payment Stage | Payment Stage Weight |
 * Payment Basis | Measurement Unit | Total Weight | Remarks
 *
 * Columns are found by header name, so their order does not matter. Weights may be written as fractions (0.8835)
 * or as percentages (88.35 or "88.35 %"); values above 1 are treated as percentages.
 * Cells holding DELETED / Deleted / [***%] mark the row as a deleted item.
 */
@Component
public class ScheduleGExcelImporter {

    public List<ScheduleGRow> read(InputStream in) throws IOException {
        DataFormatter fmt = new DataFormatter(Locale.ENGLISH);
        try (Workbook wb = WorkbookFactory.create(in)) {
            Sheet sheet = findSheet(wb);
            if (sheet == null) throw new IOException("The workbook has no 'Schedule G' sheet");

            Row header = null;
            for (int r = sheet.getFirstRowNum(); r <= Math.min(sheet.getLastRowNum(), sheet.getFirstRowNum() + 10); r++) {
                Row row = sheet.getRow(r);
                if (row != null && indexOf(row, fmt).containsKey("boq item")) { header = row; break; }
            }
            if (header == null) throw new IOException("Header row (with 'BOQ Item') not found in the Schedule G sheet");
            Map<String, Integer> col = indexOf(header, fmt);

            List<ScheduleGRow> out = new ArrayList<>();
            ScheduleGRow carry = new ScheduleGRow();     // blank cells inherit the value above (merged-cell style sheets)
            for (int r = header.getRowNum() + 1; r <= sheet.getLastRowNum(); r++) {
                Row row = sheet.getRow(r);
                if (row == null) continue;
                String stage = text(row, col.get("payment stage"), fmt);
                String category = text(row, col.get("item category"), fmt);
                String boq = text(row, col.get("boq item"), fmt);
                if (stage.isBlank() && category.isBlank() && boq.isBlank()) continue;   // empty or formula-note row

                ScheduleGRow g = new ScheduleGRow();
                g.boqItem = nz(boq, carry.boqItem);
                g.department = nz(text(row, col.get("department"), fmt), carry.department);
                g.itemCategory = nz(category, carry.itemCategory);
                g.itemSubCategory = nz(text(row, col.get("item sub-category"), fmt), sameCategory(category, carry) ? carry.itemSubCategory : null);
                g.paymentStage = emptyToNull(stage);
                g.paymentBasis = emptyToNull(text(row, col.get("payment basis"), fmt));
                g.measurementUnit = emptyToNull(text(row, col.get("measurement unit"), fmt));
                g.remarks = emptyToNull(text(row, col.get("remarks"), fmt));
                g.itemCategoryApplicable = emptyToNull(text(row, col.get("item category applicable"), fmt));

                g.scheduleWeight = weight(row, col.get("schedule weight"), fmt, carry.scheduleWeight, g);
                g.deptWeight = weight(row, col.get("dept. weight"), fmt, carry.deptWeight, g);
                g.itemWeight = weight(row, col.get("item weight"), fmt, sameCategory(category, carry) ? carry.itemWeight : null, g);
                g.paymentStageWeight = weight(row, col.get("payment stage weight"), fmt, null, g);

                if (g.itemCategoryApplicable == null) g.itemCategoryApplicable = g.deletedItem ? "No" : "Yes";
                g.sourcePage = 0;
                out.add(g);
                carry = g;
            }
            return out;
        }
    }

    // ---------------------------------------------------------------- helpers

    private static Sheet findSheet(Workbook wb) {
        for (int i = 0; i < wb.getNumberOfSheets(); i++)
            if (wb.getSheetName(i).toLowerCase(Locale.ROOT).replace(" ", "").contains("scheduleg")) return wb.getSheetAt(i);
        return null;
    }

    private static Map<String, Integer> indexOf(Row header, DataFormatter fmt) {
        Map<String, Integer> m = new HashMap<>();
        for (Cell c : header) {
            String k = fmt.formatCellValue(c).strip().toLowerCase(Locale.ROOT).replaceAll("\\s+", " ");
            if (!k.isEmpty()) m.put(k, c.getColumnIndex());
        }
        // tolerate "Item Sub Category" and "Item Sub-Category"
        if (!m.containsKey("item sub-category") && m.containsKey("item sub category"))
            m.put("item sub-category", m.get("item sub category"));
        return m;
    }

    private static String text(Row row, Integer idx, DataFormatter fmt) {
        if (idx == null) return "";
        Cell c = row.getCell(idx);
        return c == null ? "" : fmt.formatCellValue(c).strip();
    }

    private static BigDecimal weight(Row row, Integer idx, DataFormatter fmt, BigDecimal inherited, ScheduleGRow target) {
        if (idx == null) return inherited;
        Cell c = row.getCell(idx);
        if (c == null) return inherited;
        if (c.getCellType() == CellType.NUMERIC) return normalise(BigDecimal.valueOf(c.getNumericCellValue()));
        String s = fmt.formatCellValue(c).strip();
        if (s.isEmpty()) return inherited;
        String lower = s.toLowerCase(Locale.ROOT);
        if (lower.contains("delet") || lower.contains("***")) { target.deletedItem = true; return null; }
        try { return normalise(new BigDecimal(s.replace("%", "").replace(",", "").strip())); }
        catch (NumberFormatException e) { return null; }
    }

    /** 88.35 -> 0.8835 ; 0.8835 stays. Weights above 1 can only be percentages. */
    private static BigDecimal normalise(BigDecimal v) {
        return v.compareTo(BigDecimal.ONE) > 0 ? v.movePointLeft(2) : v;
    }

    private static boolean sameCategory(String category, ScheduleGRow carry) {
        return category == null || category.isBlank() || category.equals(carry.itemCategory);
    }

    private static String nz(String v, String fallback) { return v == null || v.isBlank() ? fallback : v; }
    private static String emptyToNull(String s) { return s == null || s.isBlank() ? null : s; }
}
