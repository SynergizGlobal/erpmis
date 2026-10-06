package com.swr.swrbackend.service;

import com.swr.swrbackend.entity.QualityTestMaster;
import com.swr.swrbackend.entity.TestObligation;
import com.swr.swrbackend.enums.ContractorStatus;
import com.swr.swrbackend.enums.EngineerStatus;
import com.swr.swrbackend.enums.FrequencyBasis;
import com.swr.swrbackend.enums.TestObligationSource;
import com.swr.swrbackend.entity.QualityTestApplicability;
import com.swr.swrbackend.repo.QualityTestApplicabilityRepository;
import com.swr.swrbackend.repo.QualityTestMasterValueRepository;
import com.swr.swrbackend.repo.TestObligationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.EmptyResultDataAccessException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;


@Service
@RequiredArgsConstructor
public class TestGenerationEngineServiceImpl implements TestGenerationEngineService {

    private final QualityTestMasterValueRepository qualityTestMasterrepo;
    private final TestObligationRepository testObligationrepo;
    private final QualityTestApplicabilityRepository applicabilityRepo;
    private final QualityNotificationService notificationService;
    private final JdbcTemplate jdbcTemplate;


    private BigDecimal resolveEffectiveFrequencyQuantity(QualityTestMaster master, String contractId) {
        return applicabilityRepo.findByContractIdAndQualityTestMasterIdAndActiveTrue(contractId, master.getId())
                .map(QualityTestApplicability::getFrequencyOverrideValue)
                .filter(v -> v != null)
                .orElse(master.getFrequencyQuantity());
    }

    private String resolveEffectiveFrequencyUnit(QualityTestMaster master, String contractId) {
        return applicabilityRepo.findByContractIdAndQualityTestMasterIdAndActiveTrue(contractId, master.getId())
                .map(QualityTestApplicability::getFrequencyOverrideUnit)
                .filter(u -> u != null && !u.isBlank())
                .orElse(master.getFrequencyUnit());
    }


    private String resolveContractorEmailForContract(String contractId) {
        if (contractId == null || contractId.isBlank()) return null;
        List<String> emails = jdbcTemplate.query(
                "SELECT u.email_id FROM contract c "
                        + "JOIN contractor co ON co.contractor_id = c.contractor_id_fk "
                        + "JOIN \"user\" u ON co.contractor_name = u.user_name "
                        + "WHERE c.contract_id = ?",
                (rs, rowNum) -> rs.getString("email_id"), contractId);
        return emails.isEmpty() ? null : emails.get(0);
    }

    private void notifyNewObligations(List<TestObligation> created) {
        for (TestObligation o : created) {
            NotificationContext context = NotificationContext.builder()
                    .testName(o.getTestName())
                    .materialName(o.getMaterialName())
                    .projectId(o.getProjectId())
                    .contractId(o.getContractId())
                    .batchLotNo(o.getBatchLotNo())
                    .build();
            notificationService.notifyNewTestObligation(
                    resolveContractorEmailForContract(o.getContractId()), o.getObligationCode(), context);
        }
    }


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


                default -> { /* not applicable to a Material Receipt event */ }
            }
        }

        notifyNewObligations(created);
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
                    || master.getFrequencyBasis() == FrequencyBasis.AREA_BASED
                    || master.getFrequencyBasis() == FrequencyBasis.QUANTITY_BASED) {
                created.addAll(generateQuantityBased(
                        master, projectId, sectionId, contractId, null, activityOrMaterialGroup,
                        null, cumulativeExecutedLengthOrArea, sourceReferenceId,
                        TestObligationSource.WORK_PROGRESS));
            }
        }
        notifyNewObligations(created);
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
        notifyNewObligations(created);
        return created;
    }

    @Override
    @Transactional
    public List<TestObligation> generateDueWeeklyObligations(LocalDate asOf) {
        return new ArrayList<>();
    }

    private List<TestObligation> generateQuantityBased(
            QualityTestMaster master, String projectId, Long sectionId, String contractId,
            String materialCode, String materialLabel, String batchLotNo,
            BigDecimal cumulativeTotal, Long sourceReferenceId, TestObligationSource source) {

        List<TestObligation> created = new ArrayList<>();
        BigDecimal effectiveFrequencyQuantity = resolveEffectiveFrequencyQuantity(master, contractId);
        if (cumulativeTotal == null || effectiveFrequencyQuantity == null
                || effectiveFrequencyQuantity.signum() <= 0) {
            return created;
        }

        if (sourceReferenceId != null
                && testObligationrepo.existsByQualityTestMasterIdAndSourceReferenceIdAndGeneratedFrom(
                        master.getId(), sourceReferenceId, source)) {
            return created;
        }

        BigDecimal alreadyCovered = testObligationrepo.sumCoveredQuantity(master.getId(), contractId);
        if (alreadyCovered == null) alreadyCovered = BigDecimal.ZERO;

        BigDecimal chunk = effectiveFrequencyQuantity;
        String unit = resolveEffectiveFrequencyUnit(master, contractId);
        unit = unit != null ? unit : "";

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