package com.er.erbackend.controller;

import com.er.erbackend.service.TestGenerationEngineService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

/** Run the RFI -> quality catch-up on demand (the scheduled job does the same every 10 minutes). */
@RestController
@RequestMapping("/api/quality/rfi-sync")
@RequiredArgsConstructor
public class RfiQualitySyncController {

    private final TestGenerationEngineService engine;

    @PostMapping
    public ResponseEntity<Map<String, Object>> run() {
        return ResponseEntity.ok(Map.of("created", engine.generateForPendingRfis()));
    }
}
