package com.swr.swrbackend.rfi.serviceImpl;

import com.swr.swrbackend.rfi.dto.*;
import com.swr.swrbackend.rfi.repository.RFIRepository;
import com.swr.swrbackend.rfi.service.RfiSummaryService;
import lombok.RequiredArgsConstructor;
import org.apache.poi.ss.usermodel.*;
import org.apache.poi.ss.util.CellRangeAddress;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.*;
import java.util.stream.Collectors;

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
    public List<RfiSummaryDTO> getRfiSummaryReport(String projectId, String contractId, String rfiCategory) {
        String project = blankToNull(projectId), contract = blankToNull(contractId);
        String filterCategory = categoryFilter(rfiCategory);
        List<RfiSummaryProjection> rows = rfiRepository.findRfiSummaryReport(project, contract, filterCategory);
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
    public byte[] generateExcelReport(String projectId, String contractId, String rfiCategory) {
        String category = selectedCategory(rfiCategory);
        List<RfiSummaryDTO> data = getRfiSummaryReport(projectId, contractId, category);
        List<String> cols = columns(category);
        try (Workbook wb = new XSSFWorkbook(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Sheet sheet = wb.createSheet("RFI Summary");
            CellStyle titleStyle = titleStyle(wb), head = headerStyle(wb), body = bodyStyle(wb);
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

            Row header = sheet.createRow(3);
            for (int i = 0; i < cols.size(); i++) {
                Cell c = header.createCell(i);
                c.setCellValue(cols.get(i));
                c.setCellStyle(head);
            }
            int ri = 4, serial = 1;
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
            sheet.createFreezePane(0, 4);
            sheet.setAutoFilter(new CellRangeAddress(3, Math.max(3, ri - 1), 0, cols.size() - 1));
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

    // Title styling matches the soft-blue column header palette.
    private CellStyle titleStyle(Workbook wb) {
        CellStyle s = wb.createCellStyle();
        Font f = wb.createFont();
        f.setBold(true);
        f.setFontHeightInPoints((short) 14);
        f.setColor(IndexedColors.DARK_BLUE.getIndex());
        s.setFont(f);
        s.setFillForegroundColor(IndexedColors.LIGHT_CORNFLOWER_BLUE.getIndex());
        s.setFillPattern(FillPatternType.SOLID_FOREGROUND);
        s.setAlignment(HorizontalAlignment.CENTER);
        s.setVerticalAlignment(VerticalAlignment.CENTER);
        s.setWrapText(true);
        s.setBorderBottom(BorderStyle.THIN);
        return s;
    }

    // Soft blue column headers with dark text instead of a dark-blue fill and white text.
    private CellStyle headerStyle(Workbook wb) {
        CellStyle s = wb.createCellStyle();
        Font f = wb.createFont();
        f.setBold(true);
        f.setColor(IndexedColors.DARK_BLUE.getIndex());
        s.setFont(f);
        s.setFillForegroundColor(IndexedColors.LIGHT_CORNFLOWER_BLUE.getIndex());
        s.setFillPattern(FillPatternType.SOLID_FOREGROUND);
        s.setAlignment(HorizontalAlignment.CENTER);
        s.setVerticalAlignment(VerticalAlignment.CENTER);
        s.setWrapText(true);
        s.setBorderBottom(BorderStyle.THIN);
        return s;
    }
    private CellStyle bodyStyle(Workbook wb){CellStyle s=wb.createCellStyle();s.setVerticalAlignment(VerticalAlignment.TOP);s.setWrapText(true);s.setBorderBottom(BorderStyle.HAIR);return s;}
    private String selectedCategory(String v){String c=blankToNull(v);if(c==null||"ALL".equalsIgnoreCase(c))return "ALL";c=c.toUpperCase(Locale.ROOT);if(!List.of("WORK","MATERIAL","QUALITY_OR_SAFETY").contains(c))throw new IllegalArgumentException("Unsupported RFI category: "+v);return c;}
    private String categoryFilter(String v){String c=selectedCategory(v);return "ALL".equals(c)?null:c;}
    private String blankToNull(String v){return v==null||v.trim().isEmpty()?null:v.trim();}
}
