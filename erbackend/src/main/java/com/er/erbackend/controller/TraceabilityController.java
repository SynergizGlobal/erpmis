package com.er.erbackend.controller;

import com.er.erbackend.DTO.TraceabilityDTO;
import com.er.erbackend.service.TraceabilityService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/quality/traceability")
@RequiredArgsConstructor
public class TraceabilityController {

    private final TraceabilityService traceabilityService;

    @GetMapping("/test-obligation/{id}")
    public ResponseEntity<TraceabilityDTO> getChain(@PathVariable Long id) {
        return ResponseEntity.ok(traceabilityService.getChainForObligation(id));
    }
}