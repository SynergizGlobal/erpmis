package com.er.erbackend.controller;

import com.er.erbackend.DTO.QualityTestSummaryReportDTO;
import com.er.erbackend.service.QualityTestSummaryReportService;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;

/** "Summary of Quality Control Tests during <From - To>" report. */
@RestController
@RequestMapping("/api/quality/summary-report")
@RequiredArgsConstructor
public class QualityTestSummaryReportController {

    private final QualityTestSummaryReportService reportService;

    /**
     * projectName / contractShortName / contractorName are only echoed into
     * the report heading (the frontend already has them from its dropdowns).
     */
    @GetMapping
    public ResponseEntity<QualityTestSummaryReportDTO> get(
            @RequestParam String contractId,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(required = false) String projectName,
            @RequestParam(required = false) String contractShortName,
            @RequestParam(required = false) String contractorName) {

        return ResponseEntity.ok(reportService.build(
                contractId, from, to, projectName, contractShortName, contractorName));
    }
}
