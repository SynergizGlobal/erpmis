package com.swr.swrbackend.controller;

import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.itextpdf.text.Document;
import com.itextpdf.text.Paragraph;
import com.itextpdf.text.pdf.PdfWriter;
import com.swr.swrbackend.service.AIReportService;

import jakarta.servlet.http.HttpServletResponse;

@RestController
@RequestMapping("/api/ai")
public class AIReportController {

    @Autowired
    private AIReportService reportService;

    @PostMapping("/report")
    public ResponseEntity<?> generateReport(@RequestBody Map<String, String> request) {
        try {
            String userQuery = request.get("query");
            List<Map<String, Object>> result = reportService.generateReport(userQuery);
            return ResponseEntity.ok(result);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body("Error: " + e.getMessage());
        }
    }
    @PostMapping("/report/pdf")
    public void downloadPDF(@RequestBody Map<String, String> request,
                            HttpServletResponse response) throws Exception {

        String userQuery = request.get("query");

        List<Map<String, Object>> data = reportService.generateReport(userQuery);

        response.setContentType("application/pdf");
        response.setHeader("Content-Disposition", "attachment; filename=AI_Report.pdf");

        Document document = new Document();
        PdfWriter.getInstance(document, response.getOutputStream());

        document.open();

        document.add(new Paragraph("AI Generated Report\n\n"));

        // ✅ Table-like format
        for (Map<String, Object> row : data) {
            for (Map.Entry<String, Object> entry : row.entrySet()) {
                document.add(new Paragraph(entry.getKey() + " : " + entry.getValue()));
            }
            document.add(new Paragraph("---------------------------"));
        }

        document.close();
    }   
}