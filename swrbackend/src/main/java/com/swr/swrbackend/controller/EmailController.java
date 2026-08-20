package com.swr.swrbackend.controller;

import java.util.Collections;
import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import com.swr.swrbackend.dms.service.impl.ApiEmailService;

@RestController
@RequestMapping("/api/email")
@CrossOrigin
public class EmailController {

    @Autowired
    private ApiEmailService apiEmailService;

    @PostMapping("/send-review")
    public ResponseEntity<?> sendReview(
            @RequestParam("to") String to,
            @RequestParam("subject") String subject,
            @RequestParam("body") String body,
            @RequestParam(value = "file", required = false) MultipartFile file) {

        try {
            List<String> recipients = Collections.singletonList(to);

            byte[] attachmentBytes = null;
            String attachmentFileName = null;
            String contentType = null;

            if (file != null && !file.isEmpty()) {
                attachmentBytes = file.getBytes();
                attachmentFileName = file.getOriginalFilename();
                contentType = file.getContentType();
            }

            boolean sent = apiEmailService.sendEmailWithAttachment(
                    recipients,
                    null,               // cc
                    subject,
                    body,                // HTML from buildEmailHtml()
                    "SWR PMIS",
                    attachmentFileName,
                    attachmentBytes,
                    contentType
            );

            if (sent) {
                return ResponseEntity.ok(Map.of(
                        "success", true,
                        "message", "Email sent successfully"
                ));
            } else {
                return ResponseEntity.badRequest().body(Map.of(
                        "success", false,
                        "message", "Email failed via API - check API key/endpoint"
                ));
            }
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.status(500).body(Map.of(
                    "success", false,
                    "message", "Email error: " + e.getMessage()
            ));
        }
    }
}