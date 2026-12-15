package com.er.erbackend.extract_pdf;

import com.er.erbackend.DTO.ScheduleGRow;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

public class ScheduleGParser {

    private static final Pattern PCT_PATTERN = Pattern.compile("(\\d{1,3}(?:\\.\\d+)?)\\s*%");

    // FIX #1 (the main bug): item codes are exactly "<digits>.<digits>" (e.g. 1.1, 1.12)
    // and must NOT be followed by another ".digit" — otherwise this also matches stage
    // codes like 1.4.1 / 1.4.5, which was causing currentItemCategory to be overwritten
    // with stage description text every time a stage band happened to contain another
    // stage code further down. The negative lookahead (?!\.\d) is the fix.
    private static final Pattern ITEM_CODE_PATTERN = Pattern.compile("^(\\d+\\.\\d+)(?!\\.\\d)\\s*(.*)");

    private static final Pattern SUB_CAT_PATTERN = Pattern.compile(
            "(\\d+\\.\\d+[A-Za-z]?)\\s*Group\\s*([IVX]+)[^-\\d]*?-?\\s*(\\d{1,3}(?:\\.\\d+)?)\\s*%");

    // FIX #3: capture an optional "/a", "/b" sub-item suffix as part of the code itself,
    // so "1.4.1/a" doesn't collide with / get merged into the real "1.4.1" stage row.
    private static final Pattern STAGE_CODE_PATTERN =
            Pattern.compile("(\\d+\\.\\d+\\.\\d+(?:\\s*/\\s*[A-Za-z])?)\\s*(.*)");

    public List<ScheduleGRow> parse(List<Band> bands) {
        List<ScheduleGRow> rows = new ArrayList<>();

        String currentDepartment = null;
        BigDecimal currentDeptWeight = null;
        String currentItemCategory = null;
        BigDecimal currentItemWeight = null;

        for (Band band : bands) {
            String text = band.text();
            if (text == null || text.isBlank()) continue;

            String clean = text.replaceAll("\\s+", " ").trim();
            String lower = clean.toLowerCase();

            // GAP FIX: ScheduleGRow.paymentBasis was never being populated anywhere — the
            // "Payment Procedure" column's text (your Image 17) was being read into a Cell
            // by PdfTableReader, then dropped once band.text() flattened everything into one
            // string. Every page you've shown has that column as the rightmost one, so we
            // pull it directly from the band's own cell structure rather than re-deriving it
            // from the flattened text. This is independent of the item/stage parsing fixes
            // below and applies to every row produced from this band.
            String paymentBasis = extractPaymentBasis(band);

            if (lower.contains("weightage") && lower.contains("stage")) continue;
            if (lower.contains("contract price weightages")) continue;

            // PAGE 1: Department
            if (isDepartmentLine(clean)) {
                String[] parts = clean.split("\\|");
                if (parts.length >= 2) {
                    String dept = parts[0].trim();
                    Matcher pct = PCT_PATTERN.matcher(parts[1]);
                    if (pct.find()) {
                        currentDepartment = dept;
                        currentDeptWeight = toFraction(new BigDecimal(pct.group(1)));
                    }
                } else {
                    Matcher pct = PCT_PATTERN.matcher(clean);
                    if (pct.find()) {
                        String dept = clean.substring(0, pct.start()).trim();
                        if (!dept.isBlank()) {
                            currentDepartment = dept;
                            currentDeptWeight = toFraction(new BigDecimal(pct.group(1)));
                        }
                    }
                }
                continue;
            }

            // ITEM CATEGORY (now strictly "<n>.<n>" style codes, never stage codes)
            Matcher itemCode = ITEM_CODE_PATTERN.matcher(clean);
            if (itemCode.find()) {
                String full = itemCode.group(2);

                // A genuine item-category band can still have its weight AND the first
                // sub-category/stage info packed into the same OCR band (rowspan cell).
                // That's fine now because extractCategoryName() only ever runs on a band
                // whose own code is a true item code, never a stage code.
                currentItemCategory = extractCategoryName(full);
                Matcher pct = PCT_PATTERN.matcher(full);
                if (pct.find()) {
                    currentItemWeight = toFraction(new BigDecimal(pct.group(1)));
                }

                if (STAGE_CODE_PATTERN.matcher(clean).find() || SUB_CAT_PATTERN.matcher(clean).find()) {
                    processCombinedBand(clean, currentDepartment, currentDeptWeight,
                            currentItemCategory, currentItemWeight, paymentBasis, band.page(), rows);
                }
                continue;
            }

            // SUB-CATEGORY + STAGE (no leading category code)
            if (SUB_CAT_PATTERN.matcher(clean).find()) {
                processCombinedBand(clean, currentDepartment, currentDeptWeight,
                        currentItemCategory, currentItemWeight, paymentBasis, band.page(), rows);
                continue;
            }

            // FIX #2: route every multi-stage band through processCombinedBand instead of
            // parseStageRow(). parseStageRow() only pulled out the FIRST stage match and
            // dumped every subsequent stage's text into that one row's description,
            // silently losing rows and grabbing the wrong % for the one row it kept.
            // processCombinedBand() already handles the "no sub-category" case correctly
            // (it just leaves itemSubCategory null), so this one call covers both cases.
            if (STAGE_CODE_PATTERN.matcher(clean).find()) {
                processCombinedBand(clean, currentDepartment, currentDeptWeight,
                        currentItemCategory, currentItemWeight, paymentBasis, band.page(), rows);
                continue;
            }

            // DELETED ITEMS
            if (lower.contains("deleted")) {
                ScheduleGRow row = new ScheduleGRow();
                row.department = currentDepartment;
                row.deptWeight = currentDeptWeight;
                row.itemCategory = currentItemCategory;
                row.itemWeight = currentItemWeight;
                row.paymentStage = clean;
                row.paymentBasis = paymentBasis;
                row.boqItem = "DELETED";
                row.deletedItem = true;
                row.itemCategoryApplicable = "No";
                row.validationStatus = "OK";
                row.sourcePage = band.page();
                row.measurementUnit = "Lumpsum";
                rows.add(row);
            }
        }

        // Truncate to safe DB lengths
        for (ScheduleGRow r : rows) {
            r.department = limit(r.department, 100);
            r.itemCategory = limit(r.itemCategory, 200);
            r.itemSubCategory = limit(r.itemSubCategory, 200);
            r.paymentStage = limit(r.paymentStage, 300);
            r.boqItem = limit(r.boqItem, 300);
            r.paymentBasis = limit(r.paymentBasis, 500);
            r.measurementUnit = limit(r.measurementUnit, 50);
        }
        return rows;
    }

    private String limit(String s, int max) {
        if (s == null || s.length() <= max) return s;
        return s.substring(0, max - 3) + "...";
    }

    private boolean isDepartmentLine(String clean) {
        String lower = clean.toLowerCase();
        return (lower.contains("civil") || lower.contains("electrification")
                || lower.contains("signalling") || lower.contains("telecom"))
                && clean.contains("%")
                && (clean.contains("contract price") || clean.contains("sch-"));
    }

    /**
     * Pulls the "Payment Procedure" text directly from the band's own cells instead of the
     * flattened, pipe-joined band.text(). We take the rightmost non-blank cell, which is the
     * procedure/payment-basis column in every page of this document's stage tables. We skip
     * bands that look like the 2-column department-summary rows (PdfTableReader's own
     * "text band" shortcut) or anything with too few cells to plausibly have a dedicated
     * procedure column, so we don't accidentally grab a weight or item-name cell instead.
     *
     * NOTE: this assumes the rightmost cell is reliably the procedure column across all of
     * this document's stage-table sections. That held for every page you've shown so far,
     * but if a section has a different column order this may need adjusting — happy to
     * revisit once we can see actual cellText(i) output for a sample band.
     */
    private String extractPaymentBasis(Band band) {
        int cellCount = band.cells() == null ? 0 : band.cells().size();
        if (cellCount < 4) return null; // too few columns to have its own procedure column
        for (int i = cellCount - 1; i >= 0; i--) {
            String t = band.cellText(i);
            if (t != null && !t.isBlank()) {
                return t.replaceAll("\\s+", " ").trim();
            }
        }
        return null;
    }

    private String extractCategoryName(String full) {
        String name = full.split("\\|")[0].trim();
        Matcher m = PCT_PATTERN.matcher(name);
        if (m.find()) {
            name = name.substring(0, m.start()).trim();
        }
        // Cut before the first sub-category code (e.g. "1.1A") OR stage code (e.g. "1.1.1"),
        // whichever comes first in the text — this is now safe because `full` is only ever
        // the remainder of a genuine item-level band (never a stage band), so the first
        // such code really does mark the end of the category name.
        Matcher subCode = Pattern.compile("\\d+\\.\\d+[A-Za-z]?").matcher(name);
        if (subCode.find()) {
            name = name.substring(0, subCode.start()).trim();
        }
        return name.replaceAll("[\\-:|]+$", "").trim();
    }

    private void processCombinedBand(String clean, String dept, BigDecimal deptWeight,
                                     String category, BigDecimal itemWeight, String paymentBasis,
                                     int page, List<ScheduleGRow> rows) {
        Matcher subMatcher = SUB_CAT_PATTERN.matcher(clean);
        List<String> subNames = new ArrayList<>();
        List<BigDecimal> subWeights = new ArrayList<>();
        while (subMatcher.find()) {
            subNames.add(subMatcher.group(2).trim());
            subWeights.add(toFraction(new BigDecimal(subMatcher.group(3))));
        }

        String[] stageBlocks = clean.split("(?=\\d+\\.\\d+\\.\\d+)");
        List<String> stageCodes = new ArrayList<>();
        List<String> stageDescs = new ArrayList<>();
        List<BigDecimal> stageWeights = new ArrayList<>();

        for (String block : stageBlocks) {
            Matcher sm = STAGE_CODE_PATTERN.matcher(block);
            if (!sm.find()) continue;
            String code = sm.group(1).replaceAll("\\s*/\\s*", "/"); // normalize "1.4.1 / a" -> "1.4.1/a"
            String desc = block.substring(sm.end()).trim();

            Matcher pct = PCT_PATTERN.matcher(desc);
            BigDecimal weight = null;
            if (pct.find()) {
                weight = toFraction(new BigDecimal(pct.group(1)));
                desc = desc.substring(0, pct.start()).trim() + " " + desc.substring(pct.end()).trim();
            }
            stageCodes.add(code);
            stageDescs.add(desc.trim());
            stageWeights.add(weight);
        }

        if (stageDescs.isEmpty()) {
            for (int i = 0; i < subNames.size(); i++) {
                ScheduleGRow row = new ScheduleGRow();
                row.department = dept;
                row.deptWeight = deptWeight;
                row.itemCategory = category;
                row.itemWeight = itemWeight;
                row.itemSubCategory = subNames.get(i);
                row.scheduleWeight = subWeights.get(i);
                row.paymentStage = "Sub-category: " + subNames.get(i);
                row.paymentBasis = paymentBasis;
                row.boqItem = "Item Category: " + category;
                row.validationStatus = "OK";
                row.sourcePage = page;
                row.measurementUnit = "Lumpsum";
                rows.add(row);
            }
        } else if (!subNames.isEmpty()) {
            // Per ScheduleGRow's own contract ("department x item category x sub-category x
            // payment stage"), sub-categories (Group I / Group II) and payment stages
            // (1.1.1..1.1.4) are independent dimensions, not paired by index. A band like
            // item 1.1 (2 groups x 4 stages) is meant to become the full 2x4=8-row cross
            // product: each group's weight combined with each stage's weight. The previous
            // code zipped them by index and fell back to the LAST sub-name for overflow
            // stages, which fabricated a "Group II" label on every row regardless of truth.
            for (int s = 0; s < subNames.size(); s++) {
                String subName = subNames.get(s);
                BigDecimal subWeight = subWeights.get(s);
                for (int i = 0; i < stageDescs.size(); i++) {
                    ScheduleGRow row = new ScheduleGRow();
                    row.department = dept;
                    row.deptWeight = deptWeight;
                    row.itemCategory = category;
                    row.itemWeight = itemWeight;
                    row.itemSubCategory = subName;
                    row.scheduleWeight = subWeight;
                    row.paymentStage = stageCodes.get(i) + " " + stageDescs.get(i);
                    row.paymentStageWeight = stageWeights.get(i);
                    row.paymentBasis = paymentBasis;
                    row.boqItem = "Item Category: " + category;
                    row.validationStatus = "OK";
                    row.sourcePage = page;
                    row.measurementUnit = "Lumpsum";
                    rows.add(row);
                }
            }
        } else {
            for (int i = 0; i < stageDescs.size(); i++) {
                ScheduleGRow row = new ScheduleGRow();
                row.department = dept;
                row.deptWeight = deptWeight;
                row.itemCategory = category;
                row.itemWeight = itemWeight;
                row.paymentStage = stageCodes.get(i) + " " + stageDescs.get(i);
                row.paymentStageWeight = stageWeights.get(i);
                row.paymentBasis = paymentBasis;
                row.boqItem = "Item Category: " + category;
                row.validationStatus = "OK";
                row.sourcePage = page;
                row.measurementUnit = "Lumpsum";
                rows.add(row);
            }
        }
    }

    private BigDecimal toFraction(BigDecimal val) {
        if (val == null) return null;
        if (val.compareTo(BigDecimal.ONE) > 0) {
            return val.movePointLeft(2);
        }
        return val;
    }
}