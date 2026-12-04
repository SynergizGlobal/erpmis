package com.er.erbackend.controller;

import com.er.erbackend.entity.QualityTestMaster;
import com.er.erbackend.repo.QualityTestMasterValueRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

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