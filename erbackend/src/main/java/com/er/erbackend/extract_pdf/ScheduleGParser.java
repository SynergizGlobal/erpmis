package com.er.erbackend.extract_pdf;

import com.er.erbackend.DTO.ScheduleGRow;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

public class ScheduleGParser {

    // Regex to find numbers like 88.350, 5.089, etc.
    private static final Pattern NUMBER_PATTERN = Pattern.compile("\\b(\\d{1,3}(?:\\.\\d+)?)\\s*%?");

    public List<ScheduleGRow> parse(List<Band> bands) {
        List<ScheduleGRow> rows = new ArrayList<>();

        String currentDepartment = "Unknown Department";
        String currentCategory = "Unknown Category";

        for (Band band : bands) {
            String text = band.text();
            if (text == null || text.isBlank()) continue;

            // Clean up the text to make regex easier
            String cleanText = text.replaceAll("\\s+", " ").trim();

            // 1. Skip pure header rows (e.g., "Item Weightage Stage Percentage Payment")
            if (cleanText.toLowerCase().contains("weightage") && cleanText.toLowerCase().contains("stage")) {
                continue;
            }

            // 2. Detect Department Headers (Usually short text with a large percentage at the start)
            // E.g., "Civil and track works 88.350%"
            if (cleanText.length() < 60 && (cleanText.toLowerCase().contains("works") || cleanText.toLowerCase().contains("civil"))) {
                currentDepartment = cleanText.split("\\d+")[0].trim(); // Extract text before the number
                continue; 
            }

            // 3. Detect Item Categories (e.g., "1.1 Earthwork", "1.4 Minor Bridges")
            if (cleanText.matches("^\\d+\\.\\d+.*")) {
                // Extract the category name (remove the number)
                currentCategory = cleanText.replaceAll("^\\d+\\.\\d+\\s*", "").split("\\d+%")[0].trim();
            }

            // 4. Extract all numbers from this row
            List<BigDecimal> numbers = extractNumbers(cleanText);
            
            if (numbers.isEmpty()) {
                continue; // If no numbers, it's probably just a long description block, skip it for now.
            }

            // Create a row for every meaningful band that has numbers
            ScheduleGRow row = new ScheduleGRow();
            row.validationStatus = "OK";
            row.sourcePage = band.page();
            
            row.department = currentDepartment;
            row.itemCategory = currentCategory;

            // 5. Map the extracted numbers to weights based on how many we found
            // Schedule G typically has: Department %, Category %, Stage %, Stage Weight %
            if (numbers.size() >= 1) row.scheduleWeight = toFraction(numbers.get(0));
            if (numbers.size() >= 2) row.deptWeight = toFraction(numbers.get(1));
            if (numbers.size() >= 3) row.itemWeight = toFraction(numbers.get(2));
            if (numbers.size() >= 4) row.paymentStageWeight = toFraction(numbers.get(3));

            // 6. Set the Payment Stage description (strip out the numbers to keep it clean)
            String stageDesc = cleanText.replaceAll("\\b\\d{1,3}(?:\\.\\d+)?\\s*%?", "").trim();
            row.paymentStage = stageDesc.length() > 200 ? stageDesc.substring(0, 200) + "..." : stageDesc;
            if (row.paymentStage.isBlank()) row.paymentStage = "Stage " + band.page();
            
            row.boqItem = "Extracted Item Page " + band.page();
            row.measurementUnit = "Lumpsum"; // Default

            rows.add(row);
        }

        return rows;
    }

    /**
     * Finds all decimal numbers in a string (e.g., "88.35%" -> 88.35)
     */
    private List<BigDecimal> extractNumbers(String text) {
        List<BigDecimal> list = new ArrayList<>();
        Matcher matcher = NUMBER_PATTERN.matcher(text);
        while (matcher.find()) {
            try {
                list.add(new BigDecimal(matcher.group(1)));
            } catch (NumberFormatException ignored) {}
        }
        return list;
    }

    /**
     * Converts a number to a fraction. 
     * If the number is greater than 1, it assumes it's a percentage (e.g., 88.35 becomes 0.8835)
     */
    private BigDecimal toFraction(BigDecimal val) {
        if (val == null) return null;
        if (val.compareTo(BigDecimal.ONE) > 0) {
            return val.movePointLeft(2);
        }
        return val;
    }
}