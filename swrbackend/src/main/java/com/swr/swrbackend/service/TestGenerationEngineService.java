package com.swr.swrbackend.service;

import com.swr.swrbackend.DTO.MaterialReceipt;
import com.swr.swrbackend.entity.TestObligation;

import java.util.List;

/**
 * The Test Generation Engine (box 3 in the workflow diagram).
 * Reads the Quality Test Master for the material(s) involved and, based on
 * each config's frequency basis, decides whether a new Test Obligation is due
 * and creates it. Called automatically whenever a "source event" happens
 * (material accepted, work progress logged, weekly schedule tick, source
 * approved, structure/foundation event) and can also be invoked manually.
 */
public interface TestGenerationEngineService {

    /** Entry point used when an Engineer accepts a Material Receipt. */
    List<TestObligation> generateFromMaterialReceipt(MaterialReceipt receipt);

    /** Entry point for a weekly/periodic scheduler tick (calendar-based tests). */
    List<TestObligation> generateFromWeeklySchedule(Long contractId);

    /** Entry point for work-progress driven tests: Quantity, Length, or Area based (e.g. FDT every 500 m). */
    List<TestObligation> generateFromWorkProgress(Long contractId, Long workId, java.math.BigDecimal executedQuantity);

    /** Entry point for structure/foundation events (e.g. pile P-101 executed). */
    List<TestObligation> generateFromStructureEvent(Long contractId, Long structureId, String structureCode);

    /** Entry point for source-approval events (per-source, once-only tests). */
    List<TestObligation> generateFromSourceApproval(Long contractId, Long sourceId, String sourceName);
}
