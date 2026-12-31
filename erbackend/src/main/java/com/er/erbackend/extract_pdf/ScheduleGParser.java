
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

    public static class Department {
        public int id;
        public String name;
        public BigDecimal weight;
    }

    private List<Department> lastDepartments = new ArrayList<>();

    public List<Department> getDepartments() {
        return lastDepartments;
    }

    // ---------------------------------------------------------
    // REGEX PATTERNS
    // ---------------------------------------------------------

    private static final Pattern PERCENT = Pattern.compile(
            "(?<![\\d.])(\\d{1,3}(?:\\.\\d+)?)\\s*%"
    );

    private static final Pattern DEPARTMENT_PERCENT = Pattern.compile(
            "(?i)(civil|track|electrification|signalling|signaling|telecom)"
    );

    private static final Pattern CATEGORY_CODE = Pattern.compile(
            "^\\s*(\\d+(?:\\.\\d+)+[A-Za-z]?)\\s*(.*)$"
    );

    /*
     * IMPORTANT:
     * Supports:
     * 1.1A Group-I 5.088%
     * 1.1B Group-II 21.057%
     * 1.1C Group-III 10%
     * 1.1A Group I 5.088%
     */
    private static final Pattern SUB_CATEGORY = Pattern.compile(
            "(?i)(\\d+(?:\\.\\d+)+[A-Za-z]?)\\s*" +
            "Group\\s*-?\\s*([IVXLCDM]+)\\s*" +
            "(?:[-:]\\s*)?(\\d{1,3}(?:\\.\\d+)?)\\s*%"
    );

    /*
     * Supports payment stage codes:
     * 1.1.1
     * 1.4.1/a
     * 1.4.1/b
     * 1.4.2/a
     * 1.4.2/b
     * 1.1.1 (a)
     */
    private static final Pattern STAGE_CODE = Pattern.compile(
            "(?<![\\d.])" +
            "(\\d+(?:\\.\\d+){2,}(?:\\s*/\\s*[A-Za-z])?" +
            "(?:\\s*\\(\\s*[a-z]\\s*\\))?)\\s*"
    );

    private static final Pattern WEIGHT_TOKEN = Pattern.compile(
            "(?i)(\\d{1,3}(?:\\.\\d+)?\\s*%|\\bDELETED\\b)"
    );

    private static final Pattern ANY_CODE = Pattern.compile(
            "^\\s*\\d+(?:\\.\\d+)+[A-Za-z]?\\b"
    );

    // ---------------------------------------------------------
    // MAIN PARSER
    // ---------------------------------------------------------

    public List<ScheduleGRow> parse(List<Band> bands) {

        List<ScheduleGRow> rows = new ArrayList<>();

        Map<String, BigDecimal> departmentWeights =
                new LinkedHashMap<>();

        List<Department> departments = new ArrayList<>();

        String currentDepartment = null;
        BigDecimal currentDeptWeight = null;

        String currentCategory = null;
        BigDecimal currentItemWeight = null;

        List<SubCategoryData> currentSubCategories =
                new ArrayList<>();

        for (Band band : bands) {

            if (band == null) continue;

            String fullText = normalize(band.text());

            if (fullText.isBlank()) continue;

            String lower = fullText.toLowerCase();

            // Ignore table headings
            if (lower.contains("contract price weightages")) continue;
            if (lower.contains("weightage in percentage")) continue;
            if (lower.contains("stage for payment")) continue;
            if (lower.contains("payment procedure")) continue;
            if (lower.contains("percentage weightage")) continue;
            if (lower.contains("proportions of the contract price")) continue;

            // -------------------------------------------------
            // 1. DEPARTMENT SUMMARY
            // -------------------------------------------------

            DepartmentData departmentData =
                    extractDepartment(fullText);

            if (departmentData != null) {

                departmentWeights.put(
                        departmentData.name,
                        departmentData.weight
                );

                Department d = new Department();
                d.id = departments.size() + 1;
                d.name = departmentData.name;
                d.weight = departmentData.weight;

                departments.add(d);
                continue;
            }

            // -------------------------------------------------
            // 2. READ ACTUAL TABLE CELLS
            //
            // Column 0 = Item
            // Column 1 = Item weightage / sub-category
            // Column 2 = Stage for payment
            // Column 3 = Percentage weightage
            // Column 4 = Payment procedure
            // -------------------------------------------------

            List<String> cells = getCells(band);

            String itemCell = getCell(cells, 0);
            String subCategoryCell = getCell(cells, 1);
            String stageCell = getCell(cells, 2);
            String weightCell = getCell(cells, 3);
            String procedureCell = getCell(cells, 4);

            /*
             * Some pages / merged rows may not have all five cells.
             * Use the complete band text as a fallback.
             */
            if (cells.size() < 4) {

                if (processFallback(
                        fullText,
                        band.page(),
                        departmentWeights,
                        rows
                )) {
                    continue;
                }
            }

            // -------------------------------------------------
            // 3. DEPARTMENT DETECTION
            // -------------------------------------------------

            String possibleDept = detectDepartment(
                    itemCell + " " + subCategoryCell
            );

            if (possibleDept != null) {

                String key = findDepartmentKey(
                        departmentWeights,
                        possibleDept
                );

                if (key != null) {
                    currentDepartment = key;
                    currentDeptWeight = departmentWeights.get(key);
                }
            }

            // -------------------------------------------------
            // 4. CATEGORY DETECTION
            // -------------------------------------------------

            if (!itemCell.isBlank()) {

                String category = extractCategoryName(itemCell);

                if (category != null && !category.isBlank()
                        && !isNoise(category)) {

                    currentCategory = category;

                    // New category: do not carry old subcategories.
                    currentSubCategories = new ArrayList<>();

                    currentItemWeight = null;

                    String key = detectDepartment(category);

                    if (key != null) {
                        String found = findDepartmentKey(
                                departmentWeights, key
                        );

                        if (found != null) {
                            currentDepartment = found;
                            currentDeptWeight = departmentWeights.get(found);
                        }
                    }
                }
            }

            // -------------------------------------------------
            // 5. SUB-CATEGORY EXTRACTION
            // -------------------------------------------------

            List<SubCategoryData> foundSubCategories =
                    extractSubCategories(subCategoryCell);

            if (!foundSubCategories.isEmpty()) {

                currentSubCategories = foundSubCategories;

                // Preserve first subcategory weight as fallback.
                currentItemWeight = foundSubCategories.get(0).weight;
            }

            // A category-level percentage without a Group label.
            if (currentSubCategories.isEmpty()
                    && !subCategoryCell.isBlank()
                    && !isDeletedText(subCategoryCell)) {

                Matcher pct = PERCENT.matcher(subCategoryCell);

                if (pct.find()) {
                    currentItemWeight = toFraction(
                            new BigDecimal(pct.group(1))
                    );
                }
            }

            // -------------------------------------------------
            // 6. DELETED CATEGORY
            // -------------------------------------------------

            if (isDeletedText(subCategoryCell)
                    && !hasStageCode(stageCell)) {

                ScheduleGRow row = buildRow(
                        currentDepartment,
                        currentDeptWeight,
                        currentCategory,
                        null,
                        null,
                        "DELETED",
                        null,
                        procedureCell,
                        true,
                        band.page()
                );

                row.boqItem = currentCategory == null
                        ? "DELETED"
                        : currentCategory;

                rows.add(row);
                continue;
            }

            // -------------------------------------------------
            // 7. PAYMENT STAGE EXTRACTION
            // -------------------------------------------------

            List<StageData> stages = extractStages(stageCell);

            if (stages.isEmpty()) {

                /*
                 * Some PDFs have the stage code and description
                 * in the same combined cell.
                 */
                stages = extractStages(fullText);
            }

            if (stages.isEmpty()) continue;

            // -------------------------------------------------
            // 8. PAYMENT WEIGHT EXTRACTION
            // -------------------------------------------------

            List<WeightData> weights =
                    extractWeights(weightCell);

            /*
             * Fallback for PDFs where the percentage is printed
             * beside the stage description.
             */
            if (weights.isEmpty()) {
                weights = extractWeights(stageCell);
            }

            // Attach weights to their corresponding stages.
            for (int i = 0; i < stages.size(); i++) {

                StageData stage = stages.get(i);

                if (i < weights.size()) {
                    stage.weight = weights.get(i).weight;
                    stage.deleted = weights.get(i).deleted;
                }

                if (stage.weight == null) {
                    stage.weight = extractInlineWeight(stage.description);
                }

                if (stage.deleted == false
                        && isDeletedText(stage.description)) {
                    stage.deleted = true;
                }
            }

            // -------------------------------------------------
            // 9. BUILD FINAL ROWS
            // -------------------------------------------------

            String paymentBasis = cleanProcedure(procedureCell);

            if (paymentBasis == null) {
                paymentBasis = extractProcedureFallback(fullText);
            }

            List<SubCategoryData> subCategories =
                    currentSubCategories;

            /*
             * If no group is printed, create one stage row
             * without an artificial sub-category.
             *
             * If multiple groups are printed in the same
             * category, associate the stages with each group.
             */
            if (subCategories.isEmpty()) {

                for (StageData stage : stages) {

                    boolean deleted = stage.deleted
                            || isZero(stage.weight);

                    ScheduleGRow row = buildRow(
                            currentDepartment,
                            currentDeptWeight,
                            currentCategory,
                            currentItemWeight,
                            null,
                            stage.display(),
                            stage.weight,
                            paymentBasis,
                            deleted,
                            band.page()
                    );

                    rows.add(row);
                }

            } else {

                for (SubCategoryData sub : subCategories) {

                    for (StageData stage : stages) {

                        boolean deleted = stage.deleted
                                || isZero(stage.weight)
                                || isDeletedText(stage.description);

                        ScheduleGRow row = buildRow(
                                currentDepartment,
                                currentDeptWeight,
                                currentCategory,
                                sub.weight,
                                sub.name,
                                stage.display(),
                                stage.weight,
                                paymentBasis,
                                deleted,
                                band.page()
                        );

                        rows.add(row);
                    }
                }
            }
        }

        // -----------------------------------------------------
        // 10. FINAL CLEANUP
        // -----------------------------------------------------

        for (ScheduleGRow r : rows) {

            r.department = limit(r.department, 100);
            r.boqItem = limit(r.boqItem, 300);
            r.itemCategory = limit(r.itemCategory, 200);
            r.itemSubCategory = limit(r.itemSubCategory, 200);
            r.paymentStage = limit(r.paymentStage, 300);
            r.paymentBasis = limit(r.paymentBasis, 500);
            r.measurementUnit = limit(r.measurementUnit, 50);
            r.remarks = limit(r.remarks, 500);

            if (r.validationStatus == null) {
                r.validationStatus = "OK";
            }
        }

        lastDepartments = departments;

        return rows;
    }

    // ---------------------------------------------------------
    // DATA CLASSES
    // ---------------------------------------------------------

    private static class DepartmentData {
        String name;
        BigDecimal weight;

        DepartmentData(String name, BigDecimal weight) {
            this.name = name;
            this.weight = weight;
        }
    }

    private static class SubCategoryData {
        String code;
        String name;
        BigDecimal weight;

        SubCategoryData(
                String code,
                String name,
                BigDecimal weight
        ) {
            this.code = code;
            this.name = name;
            this.weight = weight;
        }
    }

    private static class StageData {
        String code;
        String description;
        BigDecimal weight;
        boolean deleted;

        String display() {
            return (code + " " + description).trim();
        }
    }

    private static class WeightData {
        BigDecimal weight;
        boolean deleted;

        WeightData(BigDecimal weight, boolean deleted) {
            this.weight = weight;
            this.deleted = deleted;
        }
    }

    // ---------------------------------------------------------
    // CELL HELPERS
    // ---------------------------------------------------------

    private List<String> getCells(Band band) {

        List<String> result = new ArrayList<>();

        if (band.cells() == null) return result;

        for (Cell cell : band.cells()) {

            String value = cell == null ? "" : cell.text();

            result.add(normalize(value));
        }

        return result;
    }

    private String getCell(List<String> cells, int index) {

        if (index < 0 || index >= cells.size()) return "";

        return cells.get(index) == null ? "" : cells.get(index);
    }

    private String normalize(String value) {

        if (value == null) return "";

        return value
                .replace('\u00A0', ' ')
                .replaceAll("[\\t\\r]+", " ")
                .replaceAll("[ ]{2,}", " ")
                .trim();
    }

    // ---------------------------------------------------------
    // DEPARTMENT HELPERS
    // ---------------------------------------------------------

    private DepartmentData extractDepartment(String text) {

        String[] parts = text.split("\\s*\\|\\s*");

        if (parts.length < 2) return null;

        String name = parts[0].trim();
        String lower = name.toLowerCase();

        if (!(lower.contains("civil")
                || lower.contains("electrification")
                || lower.contains("signalling")
                || lower.contains("signaling")
                || lower.contains("telecom"))) {
            return null;
        }

        Matcher pct = PERCENT.matcher(parts[1]);

        if (!pct.find()) return null;

        if (!(parts[1].toLowerCase().contains("contract")
                || parts[1].toLowerCase().contains("sch-"))) {
            return null;
        }

        return new DepartmentData(
                name,
                toFraction(new BigDecimal(pct.group(1)))
        );
    }

    private String detectDepartment(String text) {

        String lower = text.toLowerCase();

        if (lower.contains("electrification")
                || lower.contains("electrification works")) {
            return "electrification";
        }

        if (lower.contains("signalling")
                || lower.contains("signaling")) {
            return "signalling";
        }

        if (lower.contains("telecom")) {
            return "telecom";
        }

        if (lower.contains("civil")
                || lower.contains("earthwork")
                || lower.contains("bridge")
                || lower.contains("blanketing")
                || lower.contains("track")) {
            return "civil";
        }

        return null;
    }

    private String findDepartmentKey(
            Map<String, BigDecimal> weights,
            String keyword
    ) {

        if (keyword == null) return null;

        String k = keyword.toLowerCase();

        for (String key : weights.keySet()) {

            String lower = key.toLowerCase();

            if (lower.contains(k)
                    || (k.equals("civil")
                    && lower.contains("track"))) {
                return key;
            }

            if (k.equals("signalling")
                    && lower.contains("signaling")) {
                return key;
            }
        }

        return null;
    }

    // ---------------------------------------------------------
    // CATEGORY HELPERS
    // ---------------------------------------------------------

    private String extractCategoryName(String text) {

        if (text == null || text.isBlank()) return null;

        String value = text.trim();

        Matcher m = CATEGORY_CODE.matcher(value);

        if (m.find()) {
            value = m.group(2).trim();
        }

        value = value.replaceAll(
                "(?i)\\b(DELETED)\\b", ""
        );

        value = value.replaceAll(
                "^[.\\-:|\\s]+|[.\\-:|\\s]+$", ""
        );

        return value.trim();
    }

    private boolean isNoise(String text) {

        String lower = text.toLowerCase();

        return lower.contains("total")
                || lower.contains("weightage")
                || lower.contains("payment")
                || lower.contains("item");
    }

    // ---------------------------------------------------------
    // SUB-CATEGORY EXTRACTION
    // ---------------------------------------------------------

    private List<SubCategoryData> extractSubCategories(String text) {

        List<SubCategoryData> result = new ArrayList<>();

        if (text == null || text.isBlank()) return result;

        Matcher matcher = SUB_CATEGORY.matcher(text);

        while (matcher.find()) {

            String code = matcher.group(1).trim();

            String roman = matcher.group(2)
                    .trim()
                    .toUpperCase();

            BigDecimal weight = toFraction(
                    new BigDecimal(matcher.group(3))
            );

            SubCategoryData sub = new SubCategoryData(
                    code,
                    roman,
                    weight
            );

            result.add(sub);
        }

        return result;
    }

    // ---------------------------------------------------------
    // PAYMENT STAGE EXTRACTION
    // ---------------------------------------------------------

    private List<StageData> extractStages(String text) {

        List<StageData> result = new ArrayList<>();

        if (text == null || text.isBlank()) return result;

        Matcher matcher = STAGE_CODE.matcher(text);

        List<Integer> starts = new ArrayList<>();
        List<Integer> ends = new ArrayList<>();
        List<String> codes = new ArrayList<>();

        while (matcher.find()) {

            starts.add(matcher.start());
            ends.add(matcher.end());

            String code = matcher.group(1)
                    .replaceAll("\\s*/\\s*", "/")
                    .replaceAll("\\s*\\(\\s*", "(")
                    .replaceAll("\\s*\\)", ")");

            codes.add(code.trim());
        }

        for (int i = 0; i < codes.size(); i++) {

            int start = ends.get(i);

            int end = i + 1 < codes.size()
                    ? starts.get(i + 1)
                    : text.length();

            String description = text.substring(start, end).trim();

            description = description.replaceAll(
                    "^[\\s|:;.-]+", ""
            );

            StageData stage = new StageData();

            stage.code = codes.get(i);
            stage.description = description;
            stage.weight = null;
            stage.deleted = false;

            result.add(stage);
        }

        return result;
    }

    private boolean hasStageCode(String text) {

        if (text == null) return false;

        return STAGE_CODE.matcher(text).find();
    }

    // ---------------------------------------------------------
    // WEIGHT EXTRACTION
    // ---------------------------------------------------------

    private List<WeightData> extractWeights(String text) {

        List<WeightData> result = new ArrayList<>();

        if (text == null || text.isBlank()) return result;

        Matcher matcher = WEIGHT_TOKEN.matcher(text);

        while (matcher.find()) {

            String token = matcher.group(1).trim();

            if (token.equalsIgnoreCase("DELETED")) {

                result.add(new WeightData(null, true));

            } else {

                String number = token.replace("%", "").trim();

                result.add(new WeightData(
                        toFraction(new BigDecimal(number)),
                        false
                ));
            }
        }

        return result;
    }

    private BigDecimal extractInlineWeight(String description) {

        if (description == null) return null;

        Matcher m = PERCENT.matcher(description);

        if (!m.find()) return null;

        return toFraction(new BigDecimal(m.group(1)));
    }

    // ---------------------------------------------------------
    // FALLBACK PARSER
    // ---------------------------------------------------------

    private boolean processFallback(
            String text,
            int page,
            Map<String, BigDecimal> departmentWeights,
            List<ScheduleGRow> rows
    ) {

        List<SubCategoryData> subs = extractSubCategories(text);
        List<StageData> stages = extractStages(text);

        if (stages.isEmpty()) return false;

        String category = null;

        Matcher cm = CATEGORY_CODE.matcher(text);

        if (cm.find()) {
            category = cm.group(2).trim();
        }

        String deptKey = detectDepartment(
                category == null ? text : category
        );

        String dept = findDepartmentKey(
                departmentWeights, deptKey
        );

        BigDecimal deptWeight = dept == null
                ? null : departmentWeights.get(dept);

        List<WeightData> weights = extractWeights(text);

        for (int i = 0; i < stages.size(); i++) {

            if (i < weights.size()) {
                stages.get(i).weight = weights.get(i).weight;
                stages.get(i).deleted = weights.get(i).deleted;
            }
        }

        String procedure = extractProcedureFallback(text);

        if (subs.isEmpty()) {

            for (StageData stage : stages) {

                rows.add(buildRow(
                        dept,
                        deptWeight,
                        category,
                        null,
                        null,
                        stage.display(),
                        stage.weight,
                        procedure,
                        stage.deleted || isZero(stage.weight),
                        page
                ));
            }

        } else {

            for (SubCategoryData sub : subs) {

                for (StageData stage : stages) {

                    rows.add(buildRow(
                            dept,
                            deptWeight,
                            category,
                            sub.weight,
                            sub.name,
                            stage.display(),
                            stage.weight,
                            procedure,
                            stage.deleted || isZero(stage.weight),
                            page
                    ));
                }
            }
        }

        return true;
    }

    // ---------------------------------------------------------
    // PAYMENT PROCEDURE
    // ---------------------------------------------------------

    private String cleanProcedure(String text) {

        if (text == null || text.isBlank()) return null;

        String value = normalize(text);

        if (value.matches("(?i)^(total|deleted|100%)$")) {
            return null;
        }

        return value;
    }

    private String extractProcedureFallback(String text) {

        if (text == null) return null;

        String lower = text.toLowerCase();

        int index = lower.indexOf("payment");

        if (index < 0) return null;

        return limit(
                normalize(text.substring(index)),
                500
        );
    }

    // ---------------------------------------------------------
    // ROW BUILDER
    // ---------------------------------------------------------

    private ScheduleGRow buildRow(
            String department,
            BigDecimal deptWeight,
            String category,
            BigDecimal itemWeight,
            String subCategory,
            String stage,
            BigDecimal stageWeight,
            String paymentBasis,
            boolean deleted,
            int page
    ) {

        ScheduleGRow row = new ScheduleGRow();

        row.boqItem = category == null
                ? "G Project Lumpsum"
                : "Item Category: " + category;

        row.scheduleWeight = BigDecimal.ONE;

        row.department = department;
        row.deptWeight = deptWeight;

        row.itemCategory = category;
        row.itemWeight = itemWeight;

        row.itemSubCategory = subCategory;

        row.itemCategoryApplicable = deleted ? "No" : "Yes";

        row.paymentStage = stage;
        row.paymentStageWeight = stageWeight;

        row.paymentBasis = paymentBasis;

        row.measurementUnit = "Lumpsum";

        row.deletedItem = deleted;

        row.sourcePage = page;

        row.validationStatus = "OK";

        row.active = true;

        return row;
    }

    // ---------------------------------------------------------
    // GENERAL HELPERS
    // ---------------------------------------------------------

    private boolean isDeletedText(String text) {

        if (text == null) return false;

        return Pattern.compile(
                "(?i)\\bDELETED\\b"
        ).matcher(text).find();
    }

    private boolean isZero(BigDecimal value) {

        return value != null
                && value.compareTo(BigDecimal.ZERO) == 0;
    }

    private BigDecimal toFraction(BigDecimal value) {

        if (value == null) return null;

        if (value.compareTo(BigDecimal.ONE) > 0) {
            return value.movePointLeft(2);
        }

        return value;
    }

    private String limit(String text, int max) {

        if (text == null || text.length() <= max) {
            return text;
        }

        return text.substring(0, max - 3) + "...";
    }
}
