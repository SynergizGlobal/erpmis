package com.er.erbackend.rfi.serviceImpl;

import java.io.ByteArrayOutputStream;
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

import com.er.erbackend.rfi.dto.RfiMeasurementDTO;
import com.er.erbackend.rfi.dto.RfiMeasurementProjection;
import com.er.erbackend.rfi.dto.RfiSummaryDTO;
import com.er.erbackend.rfi.dto.RfiSummaryProjection;
import com.er.erbackend.rfi.repository.RFIRepository;
import com.er.erbackend.rfi.service.RfiSummaryService;

import lombok.RequiredArgsConstructor;

@Service
@Transactional(readOnly = true)
@RequiredArgsConstructor
public class RfiSummaryServiceImpl implements RfiSummaryService {
    private final RFIRepository rfiRepository;

    @Override
    public List<Map<String, String>> getProjects() {
        return rfiRepository.findSummaryProjects().stream().map(row -> {
            Map<String, String> item = new LinkedHashMap<>();
            item.put("value", row[0] == null ? "" : row[0].toString());
            item.put("label", row[1] == null ? "" : row[1].toString());
            return item;
        }).collect(Collectors.toList());
    }

    @Override
    public List<Map<String, String>> getContracts(String projectId) {
        if (projectId == null || projectId.isBlank()) {
            return List.of();
        }
        return rfiRepository.findSummaryContracts(projectId).stream().map(row -> {
            Map<String, String> item = new LinkedHashMap<>();
            item.put("value", row[0] == null ? "" : row[0].toString());
            item.put("label", row[1] == null ? "" : row[1].toString());
            return item;
        }).collect(Collectors.toList());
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
            d.setStructure(p.getStructure()); d.setRfiDescription(p.getRfiDescription());
            d.setChainageFrom(p.getChainageFrom()); d.setChainageTo(p.getChainageTo());
            d.setInspectedBy(p.getInspectedBy()); d.setVerifiedBy(p.getVerifiedBy());
            d.setValidatedByPM(p.getValidatedByPM()); d.setValidatedByTL(p.getValidatedByTL());
            d.setValidatedBySSE(p.getValidatedBySSE()); d.setValidatedByAXEN(p.getValidatedByAXEN());
            d.setValidatedByDyCE(p.getValidatedByDyCE()); d.setMeasurements(new ArrayList<>());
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
                m.setActivityName(p.getActivityName()); parent.getMeasurements().add(m);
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

    private List<String> columns(String cat) {
        List<String> c = new ArrayList<>(List.of("S. No."));
        if ("ALL".equals(cat)) c.add("RFI Category");
        c.addAll(List.of("RFI No","Date of Submission","Date of Inspection"));
        if ("WORK".equals(cat)) c.addAll(List.of("Activity Details","RFI Description","Chainage From","Chainage To","Inspected By","Verified By","Validated By PM","Validated By TL","Validated By SSE","Validated By AXEN","Validated By Dy. CE","Activity","Measurement Type","Unit","Length","Breadth","Height","Nos.","Weight","Total Qty"));
        else if ("MATERIAL".equals(cat)) c.addAll(List.of("Materials","RFI Description","Inspected By","Verified By","Validated By PM","Validated By TL","Validated By SSE","Validated By AXEN","Validated By Dy. CE","Material","Measurement Type","Unit","Length","Breadth","Height","Nos.","Weight","Total Qty"));
        else if ("QUALITY_OR_SAFETY".equals(cat)) c.addAll(List.of("Structure","RFI Description","Inspected By","Verified By","Validated By PM","Validated By TL","Validated By SSE","Validated By AXEN","Validated By Dy. CE","Structure (Measurement)","Measurement Type","Unit","Length","Breadth","Height","Nos.","Weight","Total Qty"));
        else c.addAll(List.of("Activity Details","Materials","Structure","RFI Description","Chainage From","Chainage To","Inspected By","Verified By","Validated By PM","Validated By TL","Validated By SSE","Validated By AXEN","Validated By Dy. CE","Activity","Material","Structure (Measurement)","Measurement Type","Unit","Length","Breadth","Height","Nos.","Weight","Total Qty"));
        return c;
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

        v.put("Materials",r.getMaterials()); v.put("Structure",r.getStructure()); v.put("RFI Description",r.getRfiDescription());
        v.put("Chainage From",r.getChainageFrom()); v.put("Chainage To",r.getChainageTo());
        v.put("Inspected By",r.getInspectedBy()); v.put("Verified By",r.getVerifiedBy());
        v.put("Validated By PM",r.getValidatedByPM()); v.put("Validated By TL",r.getValidatedByTL());
        v.put("Validated By SSE",r.getValidatedBySSE()); v.put("Validated By AXEN",r.getValidatedByAXEN());
        v.put("Validated By Dy. CE",r.getValidatedByDyCE());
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
