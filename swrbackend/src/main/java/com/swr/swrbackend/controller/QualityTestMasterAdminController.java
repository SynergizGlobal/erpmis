package com.swr.swrbackend.controller;

import com.swr.swrbackend.DTO.QualityTestMasterRequest;
import com.swr.swrbackend.entity.QualityTestMaster;
import com.swr.swrbackend.service.QualityTestMasterAdminService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Admin CRUD for Quality Test Master (spec: "Quality Test Master –
 * Recommended Fields"). Separate path from QualityTestMasterController,
 * which only serves the read-only /by-material dropdown used elsewhere.
 */
@RestController
@RequestMapping("/api/quality/test-master-admin")
@RequiredArgsConstructor
public class QualityTestMasterAdminController {

    private final QualityTestMasterAdminService qualityTestMasterAdminService;

    @GetMapping
    public ResponseEntity<List<QualityTestMaster>> list() {
        return ResponseEntity.ok(qualityTestMasterAdminService.list());
    }

    @GetMapping("/{id}")
    public ResponseEntity<QualityTestMaster> getById(@PathVariable Long id) {
        return ResponseEntity.ok(qualityTestMasterAdminService.getById(id));
    }

    @PostMapping
    public ResponseEntity<QualityTestMaster> create(@Valid @RequestBody QualityTestMasterRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(qualityTestMasterAdminService.create(request));
    }

    @PutMapping("/{id}")
    public ResponseEntity<QualityTestMaster> update(@PathVariable Long id, @Valid @RequestBody QualityTestMasterRequest request) {
        return ResponseEntity.ok(qualityTestMasterAdminService.update(id, request));
    }

    @PutMapping("/{id}/active")
    public ResponseEntity<Void> setActive(@PathVariable Long id, @RequestParam boolean active) {
        qualityTestMasterAdminService.setActive(id, active);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        qualityTestMasterAdminService.delete(id);
        return ResponseEntity.noContent().build();
    }
}