package com.swr.swrbackend.service;

import com.swr.swrbackend.entity.TestObligation;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/**
 * Implements the "Test Generation Engine" from the Quality Test Register
 * spec: given a source event (Material Receipt, Work Progress, Calendar,
 * Source, Structure — everything except Manual, which is user-triggered),
 * reads applicable Quality Test Master rows and creates whatever
 * TestObligation rows are due per each row's configured FrequencyBasis.
 * All entry points are idempotent — safe to call repeatedly for the same
 * event without creating duplicate obligations.
 */
public interface TestGenerationEngineService {

    /**
     * Call after a Material Receipt (or one of its line items) is accepted
     * by the Engineer. Evaluates QUANTITY_BASED, PER_BATCH_LOT, PER_SOURCE
     * and WEEKLY_TIME rules for every active QualityTestMaster row matching
     * this materialCode.
     *
     * @param cumulativeQuantityReceived total accepted quantity of this
     *        material under this contract to date, INCLUDING this receipt.
     *        The caller (wherever real Material Receipt acceptance logic
     *        lives) computes this — the engine deliberately doesn't need to
     *        know the Material Receipt schema itself.
     * @param sourceReferenceId a numeric id identifying this specific
     *        receipt/line-item event, stored on generated rows for
     *        traceability (not used for PER_SOURCE dedup — see sourceKey).
     * @param sourceKey the logical source identity (e.g. supplier/quarry
     *        name) for PER_SOURCE dedup — "has this source already been
     *        tested?" per spec. Pass null if not applicable/unknown.
     */
    List<TestObligation> generateForMaterialReceipt(
            String projectId, Long sectionId, String contractId,
            String materialCode, String materialName,
            String batchLotNo, BigDecimal cumulativeQuantityReceived,
            Long sourceReferenceId, String sourceKey);

    /**
     * Call after Work Progress is approved for a length/area-based item.
     * Evaluates LENGTH_BASED / AREA_BASED rules the same way
     * generateForMaterialReceipt evaluates QUANTITY_BASED — cumulative
     * executed length/area minus what's already covered by existing
     * obligations.
     *
     * NOT YET WIRED to a real trigger — no Work Progress entity/approval
     * event has been identified in this codebase yet. The rule logic
     * itself is implemented and ready.
     */
    List<TestObligation> generateForWorkProgress(
            String projectId, Long sectionId, String contractId,
            String activityOrMaterialGroup,
            BigDecimal cumulativeExecutedLengthOrArea,
            Long sourceReferenceId);

    /**
     * Call when a structure/element event is reached (e.g. a pile is cast).
     * Evaluates PER_STRUCTURE rules.
     *
     * NOT YET WIRED to a real trigger — no Structure master/event source
     * has been identified in this codebase yet. The rule logic itself is
     * implemented and ready.
     */
    List<TestObligation> generateForStructureEvent(
            String projectId, Long sectionId, String contractId,
            String structureOrMaterialGroup, String structureKey,
            Long sourceReferenceId);

    /**
     * Call on a schedule (e.g. a daily @Scheduled job) to catch up any due
     * WEEKLY_TIME obligations that aren't tied to a specific receipt event
     * — for material groups/contracts with no Material Receipt activity in
     * the current period but still needing a periodic test per spec.
     *
     * NOT YET WIRED to a scheduled job — the rule logic itself (via
     * generateForMaterialReceipt's WEEKLY_TIME branch) is implemented and
     * ready; this just needs a caller.
     */
    List<TestObligation> generateDueWeeklyObligations(LocalDate asOf);
}