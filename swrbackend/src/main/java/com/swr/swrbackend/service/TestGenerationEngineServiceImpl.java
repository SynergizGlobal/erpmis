package com.swr.swrbackend.service;

import com.swr.swrbackend.entity.QualityTestMaster;
import com.swr.swrbackend.entity.TestObligation;
import com.swr.swrbackend.enums.ContractorStatus;
import com.swr.swrbackend.enums.EngineerStatus;
import com.swr.swrbackend.enums.FrequencyBasis;
import com.swr.swrbackend.enums.TestObligationSource;
import com.swr.swrbackend.repo.QualityTestMasterValueRepository;
import com.swr.swrbackend.repo.TestObligationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

/**
 * See TestGenerationEngineService for the overall design. This class
 * implements every FrequencyBasis rule from the "Frequency Types &
 * Automatic Test Creation" spec table. Only generateForMaterialReceipt is
 * wired to a real trigger today — the other two entry points implement the
 * same rule logic but have no real event source calling them yet (see
 * their Javadoc on the interface).
 */
@Service
@RequiredArgsConstructor
public class TestGenerationEngineServiceImpl implements TestGenerationEngineService {

    private final QualityTestMasterValueRepository qualityTestMasterrepo;
    private final TestObligationRepository testObligationrepo;

    // Arbitrary fixed epoch used only to bucket time into non-overlapping
    // periods for WEEKLY_TIME (period length varies: 7/28/84/365 days per
    // master config) — not tied to calendar week/month boundaries. Swap
    // this for real ISO week/month/quarter alignment if the business needs
    // periods to match calendar weeks specifically rather than rolling
    // N-day buckets from a fixed start point.
    private static final LocalDate PERIOD_EPOCH = LocalDate.of(2020, 1, 1);

    @Override
    @Transactional
    public List<TestObligation> generateForMaterialReceipt(
            String projectId, Long sectionId, String contractId,
            String materialCode, String materialName,
            String batchLotNo, BigDecimal cumulativeQuantityReceived,
            Long sourceReferenceId, String sourceKey) {

        List<TestObligation> created = new ArrayList<>();
        List<QualityTestMaster> masters = qualityTestMasterrepo.findByMaterialCodeAndActiveTrue(materialCode);

        for (QualityTestMaster master : masters) {
            switch (master.getFrequencyBasis()) {
                case QUANTITY_BASED -> created.addAll(generateQuantityBased(
                        master, projectId, sectionId, contractId, materialCode, materialName,
                        batchLotNo, cumulativeQuantityReceived, sourceReferenceId,
                        TestObligationSource.MATERIAL_RECEIPT));

                case PER_BATCH_LOT -> {
                    if (batchLotNo != null && !batchLotNo.isBlank()
                            && !testObligationrepo.existsByQualityTestMasterIdAndContractIdAndBatchLotNo(
                                    master.getId(), contractId, batchLotNo)) {
                        created.add(testObligationrepo.save(createObligation(master, projectId, sectionId, contractId,
                                materialCode, materialName, batchLotNo,
                                TestObligationSource.MATERIAL_RECEIPT, sourceReferenceId,
                                "Per Batch/Lot", batchLotNo, batchLotNo, null)));
                    }
                }

                case PER_SOURCE -> {
                    if (sourceKey != null && !sourceKey.isBlank()
                            && !testObligationrepo.existsByQualityTestMasterIdAndContractIdAndSourceKey(
                                    master.getId(), contractId, sourceKey)) {
                        created.add(testObligationrepo.save(createObligation(master, projectId, sectionId, contractId,
                                materialCode, materialName, batchLotNo,
                                TestObligationSource.PER_SOURCE, sourceReferenceId,
                                "Per Source", sourceKey, sourceKey, null)));
                    }
                }

                case WEEKLY_TIME -> created.addAll(generateWeeklyIfDue(
                        master, projectId, sectionId, contractId, materialCode, materialName,
                        sourceReferenceId, LocalDate.now()));

                // LENGTH_BASED / AREA_BASED / PER_STRUCTURE are driven by Work
                // Progress / Structure events, not Material Receipt — nothing
                // to do here. AS_REQUIRED is manual-only by definition.
                default -> { /* not applicable to a Material Receipt event */ }
            }
        }

        return created;
    }

    @Override
    @Transactional
    public List<TestObligation> generateForWorkProgress(
            String projectId, Long sectionId, String contractId,
            String activityOrMaterialGroup, BigDecimal cumulativeExecutedLengthOrArea,
            Long sourceReferenceId) {

        List<TestObligation> created = new ArrayList<>();
        List<QualityTestMaster> masters = qualityTestMasterrepo.findByMaterialGroupAndActiveTrue(activityOrMaterialGroup);

        for (QualityTestMaster master : masters) {
            if (master.getFrequencyBasis() == FrequencyBasis.LENGTH_BASED
                    || master.getFrequencyBasis() == FrequencyBasis.AREA_BASED) {
                created.addAll(generateQuantityBased(
                        master, projectId, sectionId, contractId, null, activityOrMaterialGroup,
                        null, cumulativeExecutedLengthOrArea, sourceReferenceId,
                        TestObligationSource.WORK_PROGRESS));
            }
        }
        return created;
    }

    @Override
    @Transactional
    public List<TestObligation> generateForStructureEvent(
            String projectId, Long sectionId, String contractId,
            String structureOrMaterialGroup, String structureKey, Long sourceReferenceId) {

        List<TestObligation> created = new ArrayList<>();
        List<QualityTestMaster> masters = qualityTestMasterrepo.findByMaterialGroupAndActiveTrue(structureOrMaterialGroup);

        for (QualityTestMaster master : masters) {
            if (master.getFrequencyBasis() == FrequencyBasis.PER_STRUCTURE
                    && structureKey != null && !structureKey.isBlank()
                    && !testObligationrepo.existsByQualityTestMasterIdAndContractIdAndSourceKey(
                            master.getId(), contractId, structureKey)) {
                created.add(testObligationrepo.save(createObligation(master, projectId, sectionId, contractId,
                        null, structureOrMaterialGroup, null,
                        TestObligationSource.PER_STRUCTURE, sourceReferenceId,
                        "Per Structure", structureKey, structureKey, null)));
            }
        }
        return created;
    }

    @Override
    @Transactional
    public List<TestObligation> generateDueWeeklyObligations(LocalDate asOf) {
        // NOTE: without a real "which contracts/materials are currently
        // active" source to iterate, this can't yet scan the whole system —
        // it needs a caller that knows which (contractId, materialCode)
        // combinations to check. Left as a documented gap rather than
        // guessing at a query that might silently miss real contracts.
        return new ArrayList<>();
    }

    // ------------------------------------------------------------------
    // Shared rule implementations
    // ------------------------------------------------------------------

    /**
     * QUANTITY_BASED / LENGTH_BASED / AREA_BASED all follow the same math:
     * take whatever's already covered by existing obligations, subtract
     * from the new cumulative total, and create one obligation per
     * frequencyQuantity-sized chunk of the uncovered remainder — including
     * a final partial chunk if the remainder doesn't divide evenly. Matches
     * the spec's own worked example: 13,000 Cum cumulative at 1/5,000 Cum
     * produces three obligations (0–5,000, 5,000–10,000, 10,000–13,000),
     * the last one partial.
     */
    private List<TestObligation> generateQuantityBased(
            QualityTestMaster master, String projectId, Long sectionId, String contractId,
            String materialCode, String materialLabel, String batchLotNo,
            BigDecimal cumulativeTotal, Long sourceReferenceId, TestObligationSource source) {

        List<TestObligation> created = new ArrayList<>();
        if (cumulativeTotal == null || master.getFrequencyQuantity() == null
                || master.getFrequencyQuantity().signum() <= 0) {
            return created;
        }

        BigDecimal alreadyCovered = testObligationrepo.sumCoveredQuantity(master.getId(), contractId);
        if (alreadyCovered == null) alreadyCovered = BigDecimal.ZERO;

        BigDecimal chunk = master.getFrequencyQuantity();
        String unit = master.getFrequencyUnit() != null ? master.getFrequencyUnit() : "";

        while (alreadyCovered.compareTo(cumulativeTotal) < 0) {
            BigDecimal from = alreadyCovered;
            BigDecimal to = from.add(chunk).min(cumulativeTotal);

            String reason = "1 per " + chunk.stripTrailingZeros().toPlainString() + " " + unit;
            String coverage = from.stripTrailingZeros().toPlainString() + "\u2013"
                    + to.stripTrailingZeros().toPlainString() + " " + unit;

            TestObligation obligation = createObligation(master, projectId, sectionId, contractId,
                    materialCode, materialLabel, batchLotNo, source, sourceReferenceId,
                    reason, null, coverage, null);
            obligation.setQuantityFrom(from);
            obligation.setQuantityTo(to);
            created.add(testObligationrepo.save(obligation));

            alreadyCovered = to;
        }

        return created;
    }

    private List<TestObligation> generateWeeklyIfDue(
            QualityTestMaster master, String projectId, Long sectionId, String contractId,
            String materialCode, String materialLabel, Long sourceReferenceId, LocalDate asOf) {

        List<TestObligation> created = new ArrayList<>();
        Integer periodDays = master.getPeriodDays();
        if (periodDays == null || periodDays <= 0) {
            return created;
        }

        long daysSinceEpoch = ChronoUnit.DAYS.between(PERIOD_EPOCH, asOf);
        long periodIndex = daysSinceEpoch / periodDays;
        LocalDate periodStart = PERIOD_EPOCH.plusDays(periodIndex * periodDays);

        boolean alreadyDue = testObligationrepo.existsForCurrentPeriod(
                master.getId(), contractId, periodStart.atStartOfDay());

        if (!alreadyDue) {
            String periodLabel = periodDays + "-day period starting " + periodStart;
            TestObligation obligation = createObligation(master, projectId, sectionId, contractId,
                    materialCode, materialLabel, null, TestObligationSource.WEEKLY_SCHEDULE,
                    sourceReferenceId, periodLabel, null, periodLabel, null);
            created.add(testObligationrepo.save(obligation));
        }
        return created;
    }

    private TestObligation createObligation(
            QualityTestMaster master, String projectId, Long sectionId, String contractId,
            String materialCode, String materialName, String batchLotNo,
            TestObligationSource source, Long sourceReferenceId,
            String generationReason, String sourceKey, String obligationBasisCoverage,
            LocalDate requiredByDate) {

        return TestObligation.builder()
                .obligationCode("QT-" + LocalDate.now().getYear() + "-"
                        + UUID.randomUUID().toString().substring(0, 5).toUpperCase())
                .projectId(projectId)
                .sectionId(sectionId)
                .contractId(contractId)
                .materialCode(materialCode)
                .materialName(materialName)
                .qualityTestMasterId(master.getId())
                .testName(master.getTestName())
                .generatedFrom(source)
                .sourceReferenceId(sourceReferenceId)
                .sourceKey(sourceKey)
                .batchLotNo(batchLotNo)
                .generationReason(generationReason)
                .obligationBasisCoverage(obligationBasisCoverage)
                .requiredByDate(requiredByDate)
                .contractorStatus(ContractorStatus.PENDING)
                .engineerStatus(EngineerStatus.PENDING)
                .build();
    }
}