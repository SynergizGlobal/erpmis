package com.er.erbackend.extract_pdf;

import com.er.erbackend.DTO.ScheduleGRow;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

public class ScheduleGParser {

    /** One row of the page-1 department summary table — save these to your department
     *  table (with weightage) and match ScheduleGRow.department against Department.name
     *  to get the FK, per the design you described. */
    public static class Department {
        public int id;
        public String name;
        public BigDecimal weight;
    }

    /** Populated by the most recent parse() call. */
    private List<Department> lastDepartments = new ArrayList<>();

    /** The departments found in the page-1 summary table during the last parse() call,
     *  in document order, each with a sequential id (1, 2, 3, 4...) you can use as the
     *  department table's primary key when you persist them. */
    public List<Department> getDepartments() {
        return lastDepartments;
    }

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

    // Matches EITHER a percentage OR the literal word "Deleted" in the weight column, in
    // the order they appear, so a row like item 1.4 (mostly "Deleted" stages with only 3
    // real percentages near the end) doesn't shift every weight onto the wrong stage.
    private static final Pattern WEIGHT_TOKEN_PATTERN =
            Pattern.compile("(?i)(\\d{1,3}(?:\\.\\d+)?\\s*%|deleted)");

    public List<ScheduleGRow> parse(List<Band> bands) {
        List<ScheduleGRow> rows = new ArrayList<>();

        String currentDepartment = null;
        BigDecimal currentDeptWeight = null;
        String currentItemCategory = null;
        BigDecimal currentItemWeight = null;

        // All four departments (Civil, Electrification, Signalling, Telecom) are listed
        // together in one summary block on page 1, BEFORE any item rows — but their actual
        // item schedules appear later, in separate sections of the document. So we collect
        // them here instead of overwriting a single currentDepartment as we read the summary
        // table (that would leave currentDepartment stuck on whichever was listed LAST —
        // "Telecom works" — for every row in the entire document). We assign the real
        // department per row later, based on which section of the document we're actually in.
        //
        // These come ONLY from the real page-1 rows (isDepartmentLine below) — no hardcoding.
        // This requires PdfTableReader to actually hand us the department-name cell's text,
        // which it currently does not (see the PdfTableReader fix in the same delivery).
        Map<String, BigDecimal> departmentWeights = new LinkedHashMap<>();
        List<Department> departments = new ArrayList<>();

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

            // PAGE 1: Department summary table. These are the real source-of-truth rows —
            // save each one into `departments` (for your department table, with weightage)
            // AND into the departmentWeights map (used below to tag every schedule row with
            // the matching department). Don't set currentDepartment directly here (see note
            // above on why).
            if (isDepartmentLine(clean)) {
                String dept = null;
                BigDecimal weight = null;
                String[] parts = clean.split("\\|");
                if (parts.length >= 2) {
                    Matcher pct = PCT_PATTERN.matcher(parts[1]);
                    if (pct.find()) {
                        dept = parts[0].trim();
                        weight = toFraction(new BigDecimal(pct.group(1)));
                    }
                } else {
                    Matcher pct = PCT_PATTERN.matcher(clean);
                    if (pct.find()) {
                        String candidate = clean.substring(0, pct.start()).trim();
                        if (!candidate.isBlank()) {
                            dept = candidate;
                            weight = toFraction(new BigDecimal(pct.group(1)));
                        }
                    }
                }
                if (dept != null && weight != null) {
                    departmentWeights.put(dept, weight);
                    Department d = new Department();
                    d.id = departments.size() + 1;
                    d.name = dept;
                    d.weight = weight;
                    departments.add(d);
                }
                continue;
            }

            // Bare section header for the Electrification schedule (e.g. "Railway
            // Electrification Works", page 32) — this line has no "%", so isDepartmentLine()
            // above correctly ignores it; it needs its own check to flip the department for
            // everything that follows.
            if (lower.contains("electrification") && !clean.contains("%")) {
                String key = findDeptKey(departmentWeights, "trification"); // matches the
                // PDF's own typo "Eletrification" as well as the correct spelling
                if (key != null) {
                    currentDepartment = key;
                    currentDeptWeight = departmentWeights.get(key);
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

                // Switch department when the item-category text itself signals a new
                // section (e.g. "2.1 Signalling works", "2.4 Telecommunication"), and fall
                // back to "Civil and track works" the first time we see ANY item at all
                // (there's no explicit "1.0 Civil engineering works" banner in this document
                // — items just start directly at "1.1 Earthwork").
                String catLower = currentItemCategory == null ? "" : currentItemCategory.toLowerCase();
                String deptKey = null;
                if (catLower.contains("telecom")) {
                    deptKey = findDeptKey(departmentWeights, "telecom");
                } else if (catLower.contains("signalling")) {
                    deptKey = findDeptKey(departmentWeights, "signalling");
                } else if (catLower.contains("electrification") || catLower.contains("eletrification")) {
                    deptKey = findDeptKey(departmentWeights, "trification");
                }
                if (deptKey != null) {
                    currentDepartment = deptKey;
                    currentDeptWeight = departmentWeights.get(deptKey);
                } else if (currentDepartment == null) {
                    deptKey = findDeptKey(departmentWeights, "civil");
                    if (deptKey != null) {
                        currentDepartment = deptKey;
                        currentDeptWeight = departmentWeights.get(deptKey);
                    }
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
        this.lastDepartments = departments;
        return rows;
    }

    private String limit(String s, int max) {
        if (s == null || s.length() <= max) return s;
        return s.substring(0, max - 3) + "...";
    }

    private boolean isDepartmentLine(String clean) {
        String lower = clean.toLowerCase();
        // FIX: both "contract price" and "sch-" were being checked against `clean` (original
        // case) instead of `lower` — the actual text is "...Contract Price of SCH- G", so
        // the lowercase literal never matched and this always returned false, which is why
        // Department / Dept. Weight were blank on every single row.
        return (lower.contains("civil") || lower.contains("electrification")
                || lower.contains("signalling") || lower.contains("telecom"))
                && clean.contains("%")
                && (lower.contains("contract price") || lower.contains("sch-"));
    }

    /** Finds a department-map key whose lowercase text contains the given keyword. */
    private String findDeptKey(Map<String, BigDecimal> departmentWeights, String keywordLower) {
        for (String key : departmentWeights.keySet()) {
            if (key.toLowerCase().contains(keywordLower)) return key;
        }
        return null;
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

    /**
     * A cell is the "stage weight" column when, after stripping out the literal word
     * "Deleted" (used in place of a percentage for some rows, e.g. page 8/18's tables),
     * everything left is just digits, dots, "%" and whitespace — i.e. it's not prose and
     * it's not the stage-description or category cell (those always have letters).
     */
    private boolean looksLikeBareWeightColumn(String seg) {
        String stripped = seg.replaceAll("(?i)\\bdeleted\\b", "").trim();
        return !stripped.isEmpty() && stripped.matches("[\\d.%\\s]+");
    }

    /**
     * "Item Category Applicable": No when the entry is Deleted or its weight is exactly 0%;
     * Yes for everything else, per your mam's rule.
     */
    private String applicability(boolean notApplicable) {
        return notApplicable ? "No" : "Yes";
    }

    private boolean isZero(BigDecimal weight) {
        return weight != null && weight.compareTo(BigDecimal.ZERO) == 0;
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
        // Band.text() joins cells with " | ", skipping blank ones — so splitting on "|" here
        // recovers the real table-column boundaries without needing to touch Band/Cell
        // directly. Segment COUNT varies row to row (blank cells vanish from the join), but
        // each segment present is still the full, untouched content of exactly one cell.
        String[] segments = clean.split("\\s*\\|\\s*");
        String subCatSegment = null;  // the "Group I/II..." cell
        String stageSegment = null;   // the cell with all the stage code+description paragraphs
        String weightSegment = null;  // the cell with just the stage-weight percentages
        for (String seg : segments) {
            if (subCatSegment == null && SUB_CAT_PATTERN.matcher(seg).find()) {
                subCatSegment = seg;
            } else if (stageSegment == null && STAGE_CODE_PATTERN.matcher(seg).find()) {
                stageSegment = seg;
            } else if (weightSegment == null && looksLikeBareWeightColumn(seg)) {
                weightSegment = seg;
            }
        }
        if (stageSegment == null) stageSegment = clean; // degenerate band: no "|" survived at all

        // FIX: scan the FULL band text for Group I/II entries, not just the single segment
        // first classified as "the" sub-category segment. If OCR/grid splits "1.1A GroupI-
        // 5.088%" and "1.1B Group II-21.057%" into two separate pipe-segments for any reason,
        // restricting the scan to one segment silently drops whichever one wasn't picked —
        // which is exactly why only "Group II" was coming through. SUB_CAT_PATTERN requires
        // the literal word "Group" + a roman numeral + a percentage, specific enough that
        // scanning the whole band text is safe (won't false-match stage/payment-basis text).
        Matcher subMatcher = SUB_CAT_PATTERN.matcher(clean);
        List<String> subNames = new ArrayList<>();
        List<BigDecimal> subWeights = new ArrayList<>();
        while (subMatcher.find()) {
            subNames.add(subMatcher.group(2).trim());
            subWeights.add(toFraction(new BigDecimal(subMatcher.group(3))));
        }

        String[] stageBlocks = stageSegment.split("(?=\\d+\\.\\d+\\.\\d+)");
        List<String> stageCodes = new ArrayList<>();
        List<String> stageDescs = new ArrayList<>();

        for (String block : stageBlocks) {
            Matcher sm = STAGE_CODE_PATTERN.matcher(block);
            if (!sm.find()) continue;
            String code = sm.group(1).replaceAll("\\s*/\\s*", "/"); // normalize "1.4.1 / a" -> "1.4.1/a"
            // FIX: group(2) IS the remainder of the block already — it's the greedy (.*) that
            // matched it. block.substring(sm.end()) was always empty, since the match itself
            // (group 0) already consumed the whole rest of the block via that greedy (.*).
            // That's why Payment Stage was only ever showing the bare code.
            String desc = sm.group(2).trim();
            stageCodes.add(code);
            stageDescs.add(desc);
        }

        // Weights come from the SEPARATE weight column now, matched to stages purely by
        // left-to-right order within that column — not by searching for a "%" inside each
        // stage's own description. Searching inside the description was the other half of
        // the original bug: since columns are concatenated column-by-column (not
        // row-by-row), the first stage in a group would usually find no "%" in its own
        // text at all, and the LAST stage would swallow the entire weight column plus the
        // payment-procedure paragraph after it, picking up the wrong number.
        //
        // FIX: the weight column isn't always pure percentages — rows like item 1.4 (Major
        // Bridges) mix "Deleted" in with real percentages (e.g. 7 "Deleted" stages then 3
        // real ones). Scanning for PCT_PATTERN alone silently skips every "Deleted" token,
        // which shifts all the real percentages onto the wrong stages by however many
        // "Deleted" entries came before them. WEIGHT_TOKEN_PATTERN matches both token types
        // in order, so each position lines up with its actual stage.
        List<BigDecimal> stageWeights = new ArrayList<>();
        List<Boolean> stageWeightDeleted = new ArrayList<>();
        if (weightSegment != null) {
            Matcher wt = WEIGHT_TOKEN_PATTERN.matcher(weightSegment);
            while (wt.find()) {
                String tok = wt.group(1);
                if (tok.toLowerCase().contains("delete")) {
                    stageWeights.add(null);
                    stageWeightDeleted.add(true);
                } else {
                    stageWeights.add(toFraction(new BigDecimal(tok.replaceAll("[^0-9.]", ""))));
                    stageWeightDeleted.add(false);
                }
            }
        } else {
            // No separate weight column found (degenerate band) — fall back to pulling a
            // token out of each stage's own text, same idea, so we still get *something*.
            for (int i = 0; i < stageDescs.size(); i++) {
                Matcher pct = PCT_PATTERN.matcher(stageDescs.get(i));
                if (pct.find()) {
                    stageWeights.add(toFraction(new BigDecimal(pct.group(1))));
                    stageWeightDeleted.add(false);
                    stageDescs.set(i, (stageDescs.get(i).substring(0, pct.start()) + " "
                            + stageDescs.get(i).substring(pct.end())).trim());
                } else {
                    stageWeights.add(null);
                    stageWeightDeleted.add(stageDescs.get(i).toLowerCase().contains("delete"));
                }
            }
        }
        while (stageWeights.size() < stageDescs.size()) {
            stageWeights.add(null);
            stageWeightDeleted.add(false);
        }

        if (stageDescs.isEmpty()) {
            for (int i = 0; i < subNames.size(); i++) {
                boolean na = isZero(subWeights.get(i));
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
                row.itemCategoryApplicable = applicability(na);
                row.deletedItem = na;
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
                    boolean na = stageWeightDeleted.get(i)
                            || stageDescs.get(i).toLowerCase().contains("delete")
                            || isZero(stageWeights.get(i));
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
                    row.itemCategoryApplicable = applicability(na);
                    row.deletedItem = na;
                    row.validationStatus = "OK";
                    row.sourcePage = page;
                    row.measurementUnit = "Lumpsum";
                    rows.add(row);
                }
            }
        } else {
            for (int i = 0; i < stageDescs.size(); i++) {
                boolean na = stageWeightDeleted.get(i)
                        || stageDescs.get(i).toLowerCase().contains("delete")
                        || isZero(stageWeights.get(i));
                ScheduleGRow row = new ScheduleGRow();
                row.department = dept;
                row.deptWeight = deptWeight;
                row.itemCategory = category;
                row.itemWeight = itemWeight;
                row.paymentStage = stageCodes.get(i) + " " + stageDescs.get(i);
                row.paymentStageWeight = stageWeights.get(i);
                row.paymentBasis = paymentBasis;
                row.boqItem = "Item Category: " + category;
                row.itemCategoryApplicable = applicability(na);
                row.deletedItem = na;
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