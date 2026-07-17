package com.swr.swrbackend.controller;

import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import com.swr.swrbackend.service.ApsService;

@RestController
@RequestMapping("/api/aps")
public class ApsController {

    @Autowired
    private ApsService apsService;

    /**
     * Generate APS Access Token
     */
    @GetMapping("/token")
    public ResponseEntity<?> getToken() {
        try {
            Map<String, Object> token = apsService.getAccessToken();
            return ResponseEntity.ok(token);
        } catch (Exception e) {
            return ResponseEntity.badRequest()
                    .body("Failed to generate token: " + e.getMessage());
        }
    }

    /**
     * Upload model to APS Bucket
     */
    @PostMapping("/upload")
    public ResponseEntity<?> uploadModel(@RequestParam("file") MultipartFile file) {
        try {
            String urn = apsService.uploadModel(file);

            return ResponseEntity.ok(
                    Map.of(
                            "success", true,
                            "urn", urn,
                            "message", "File uploaded successfully"
                    )
            );
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(
                    Map.of(
                            "success", false,
                            "message", e.getMessage()
                    )
            );
        }
    }

    /**
     * Start Translation (DWG / IFC / RVT)
     */
    @PostMapping("/translate/{urn}")
    public ResponseEntity<?> translateModel(@PathVariable String urn) {
        try {
            apsService.translateModel(urn);

            return ResponseEntity.ok(
                    Map.of(
                            "success", true,
                            "message", "Translation started"
                    )
            );
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(
                    Map.of(
                            "success", false,
                            "message", e.getMessage()
                    )
            );
        }
    }

    /**
     * Get Translation Status
     */
    @GetMapping("/status/{urn}")
    public ResponseEntity<?> getStatus(@PathVariable String urn) {
        try {
            Map<String, Object> status = apsService.getTranslationStatus(urn);
            return ResponseEntity.ok(status);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }
}