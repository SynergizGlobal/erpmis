package com.er.erbackend.controller;

import com.er.erbackend.entity.TestObligation;
import com.er.erbackend.service.TestGenerationEngineService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;

@RestController
@RequestMapping("/api/quality/test-generation-engine/simulate")
@RequiredArgsConstructor
public class TestGenerationEngineSimulationController {

    private final TestGenerationEngineService testGenerationEngineService;
    @PostMapping("/material-receipt")
    public ResponseEntity<List<TestObligation>> simulateMaterialReceipt(
            @RequestParam String projectId,
            @RequestParam(required = false) Long sectionId,
            @RequestParam String contractId,
            @RequestParam String materialCode,
            @RequestParam(required = false) String materialName,
            @RequestParam(required = false) String batchLotNo,
            @RequestParam BigDecimal cumulativeQuantityReceived,
            @RequestParam(required = false) Long sourceReferenceId,
            @RequestParam(required = false) String sourceKey) {

        List<TestObligation> created = testGenerationEngineService.generateForMaterialReceipt(
                projectId, sectionId, contractId, materialCode, materialName,
                batchLotNo, cumulativeQuantityReceived, sourceReferenceId, sourceKey);

        return ResponseEntity.ok(created);
    }

    @PostMapping("/work-progress")
    public ResponseEntity<List<TestObligation>> simulateWorkProgress(
            @RequestParam String projectId,
            @RequestParam(required = false) Long sectionId,
            @RequestParam String contractId,
            @RequestParam String activityOrMaterialGroup,
            @RequestParam BigDecimal cumulativeExecutedLengthOrArea,
            @RequestParam(required = false) Long sourceReferenceId) {

        List<TestObligation> created = testGenerationEngineService.generateForWorkProgress(
                projectId, sectionId, contractId, activityOrMaterialGroup,
                cumulativeExecutedLengthOrArea, sourceReferenceId);

        return ResponseEntity.ok(created);
    }

    @PostMapping("/structure-event")
    public ResponseEntity<List<TestObligation>> simulateStructureEvent(
            @RequestParam String projectId,
            @RequestParam(required = false) Long sectionId,
            @RequestParam String contractId,
            @RequestParam String structureOrMaterialGroup,
            @RequestParam String structureKey,
            @RequestParam(required = false) Long sourceReferenceId) {

        List<TestObligation> created = testGenerationEngineService.generateForStructureEvent(
                projectId, sectionId, contractId, structureOrMaterialGroup, structureKey, sourceReferenceId);

        return ResponseEntity.ok(created);
    }
}
