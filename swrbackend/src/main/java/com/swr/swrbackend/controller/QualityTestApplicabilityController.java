package com.swr.swrbackend.controller;

import com.swr.swrbackend.DTO.QualityTestApplicabilityRequest;
import com.swr.swrbackend.entity.QualityTestApplicability;
import com.swr.swrbackend.service.QualityTestApplicabilityService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Admin CRUD for the per-contract "Quality Test Applicability" override
 * (spec Slide 66) — a contract-specific frequency override layered on top
 * of the generic Quality Test Master.
 */
@RestController
@RequestMapping("/api/quality/test-applicability-admin")
@RequiredArgsConstructor
public class QualityTestApplicabilityController {

    private final QualityTestApplicabilityService service;

    @GetMapping
    public ResponseEntity<List<QualityTestApplicability>> list(
            @RequestParam(required = false) String contractId) {
        return ResponseEntity.ok(contractId != null ? service.listByContract(contractId) : service.list());
    }

    @GetMapping("/{id}")
    public ResponseEntity<QualityTestApplicability> getById(@PathVariable Long id) {
        return ResponseEntity.ok(service.getById(id));
    }

    @PostMapping
    public ResponseEntity<QualityTestApplicability> create(@Valid @RequestBody QualityTestApplicabilityRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.create(request));
    }

    @PutMapping("/{id}")
    public ResponseEntity<QualityTestApplicability> update(
            @PathVariable Long id, @Valid @RequestBody QualityTestApplicabilityRequest request) {
        return ResponseEntity.ok(service.update(id, request));
    }

    @PutMapping("/{id}/active")
    public ResponseEntity<Void> setActive(@PathVariable Long id, @RequestParam boolean active) {
        service.setActive(id, active);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }
}
