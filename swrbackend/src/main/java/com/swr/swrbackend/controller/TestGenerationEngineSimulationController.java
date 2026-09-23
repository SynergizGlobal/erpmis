package com.swr.swrbackend.controller;

import com.swr.swrbackend.entity.TestObligation;
import com.swr.swrbackend.service.TestGenerationEngineService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;

/**
 * TEMPORARY — lets you manually exercise the Test Generation Engine's rule
 * logic before the real Material Receipt / Work Progress / Structure
 * trigger points are wired. Call these directly (Postman/curl) with test
 * data; every obligation it creates is a real, saved TestObligation row
 * that will show up in the actual Quality Test Register grid, so you can
 * verify both the rule math AND the UI rendering in one step.
 *
 * DELETE THIS CONTROLLER once the real triggers (Material Receipt
 * acceptance, Work Progress approval, Structure events) call
 * TestGenerationEngineService directly — it exists purely to make the
 * engine testable in isolation right now.
 */
@RestController
@RequestMapping("/api/quality/test-generation-engine/simulate")
@RequiredArgsConstructor
public class TestGenerationEngineSimulationController {

    private final TestGenerationEngineService testGenerationEngineService;

    /**
     * Exercises QUANTITY_BASED, PER_BATCH_LOT, PER_SOURCE and WEEKLY_TIME —
     * whichever apply, based on which QualityTestMaster rows exist for the
     * given materialCode. Call this repeatedly with an increasing
     * cumulativeQuantityReceived to see QUANTITY_BASED create new chunks
     * only for the newly-uncovered amount each time.
     *
     * Example (matches the seeded data): materialCode=IM-TEST-001,
     * contractId=P01EN01, cumulativeQuantityReceived=13000 should produce
     * three obligations for the QUANTITY_BASED "Compressive Strength Test"
     * row (0–50, 50–100... — check the seed data's actual frequencyQuantity
     * to see the real chunk size).
     */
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

    /** Exercises LENGTH_BASED / AREA_BASED, matched by materialGroup (activity name). */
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

    /** Exercises PER_STRUCTURE, matched by materialGroup (structure type) + a unique structureKey (e.g. "Pile P-104"). */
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
