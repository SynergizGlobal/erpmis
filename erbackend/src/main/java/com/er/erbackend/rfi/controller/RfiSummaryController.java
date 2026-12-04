package com.er.erbackend.rfi.controller;

import java.io.IOException;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.format.annotation.DateTimeFormat;

import com.er.erbackend.rfi.dto.RfiSummaryDTO;
import com.er.erbackend.rfi.service.RfiSummaryService;

import jakarta.servlet.http.HttpServletResponse;

@RestController
@RequestMapping("/api/rfi-summary")
public class RfiSummaryController {
    private final RfiSummaryService service;

    public RfiSummaryController(RfiSummaryService service) {
        this.service = service;
    }

    @GetMapping("/projects")
    public ResponseEntity<List<Map<String, String>>> getProjects() {
        return ResponseEntity.ok(service.getProjects());
    }

    @GetMapping("/contracts")
    public ResponseEntity<List<Map<String, String>>> getContracts(
            @RequestParam("projectId") String projectId) {
        return ResponseEntity.ok(service.getContracts(projectId));
    }

    @GetMapping("/categories")
    public ResponseEntity<List<Map<String, String>>> getCategories(
            @RequestParam("projectId") String projectId,
            @RequestParam("contractId") String contractId) {
        return ResponseEntity.ok(service.getCategories(projectId, contractId));
    }

    @GetMapping("/date-range")
    public ResponseEntity<Map<String, String>> getDateRange(
            @RequestParam("projectId") String projectId,
            @RequestParam("contractId") String contractId,
            @RequestParam(defaultValue = "ALL") String rfiCategory) {
        return ResponseEntity.ok(service.getDateRange(projectId, contractId, rfiCategory));
    }

    @GetMapping("/report")
    public List<RfiSummaryDTO> getReport(
            @RequestParam(required = false) String projectId,
            @RequestParam(required = false) String contractId,
            @RequestParam(defaultValue = "ALL") String rfiCategory,
            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dateFrom,
            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dateTo) {
        return service.getRfiSummaryReport(projectId, contractId, rfiCategory, dateFrom, dateTo);
    }

    /**
     * Generates an Excel workbook whose columns depend on the selected RFI category.
     * Supported categories: WORK, QUALITY_OR_SAFETY, MATERIAL, ALL.
     */
    @GetMapping("/report/excel")
    public void exportExcel(
            @RequestParam(required = false) String projectId,
            @RequestParam(required = false) String contractId,
            @RequestParam(defaultValue = "ALL") String rfiCategory,
            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dateFrom,
            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dateTo,
            HttpServletResponse response) throws IOException {

        byte[] workbook = service.generateExcelReport(projectId, contractId, rfiCategory, dateFrom, dateTo);
        String category = normalizeCategory(rfiCategory);
        String filename = "RFI_Summary_" + category + ".xlsx";

        response.setContentType(
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
        response.setHeader(HttpHeaders.CONTENT_DISPOSITION,
                "attachment; filename=\"" + filename + "\"");
        response.setContentLength(workbook.length);
        response.getOutputStream().write(workbook);
        response.flushBuffer();
    }

    private String normalizeCategory(String category) {
        if (category == null || category.isBlank()) return "ALL";
        String normalized = category.trim().toUpperCase();
        if (!normalized.equals("ALL")
                && !normalized.equals("WORK")
                && !normalized.equals("MATERIAL")
                && !normalized.equals("QUALITY_OR_SAFETY")) {
            throw new IllegalArgumentException("Unsupported RFI category: " + category);
        }
        return normalized;
    }
}
