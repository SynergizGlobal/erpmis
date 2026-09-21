package com.swr.swrbackend.controller;

import com.swr.swrbackend.entity.QualityTestMaster;
import com.swr.swrbackend.repo.QualityTestMasterValueRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Read-only lookup used to populate the "Create Test Obligation" modal's
 * Test Name dropdown (manual / AS_REQUIRED tests) and, more generally, any
 * screen that needs to know which tests apply to a material.
 */
@RestController
@RequestMapping("/api/quality/test-master")
@RequiredArgsConstructor
public class QualityTestMasterValueController {

    private final QualityTestMasterValueRepository qualityTestMasterValueRepository;

    @GetMapping("/by-material/{materialCode}")
    public ResponseEntity<List<QualityTestMaster>> byMaterial(@PathVariable String materialCode) {
        return ResponseEntity.ok(qualityTestMasterValueRepository.findByMaterialCodeAndActiveTrue(materialCode));
    }

    @GetMapping("/by-group/{materialGroup}")
    public ResponseEntity<List<QualityTestMaster>> byGroup(@PathVariable String materialGroup) {
        return ResponseEntity.ok(qualityTestMasterValueRepository.findByMaterialGroupAndActiveTrue(materialGroup));
    }
}