/*
 * package com.swr.swrbackend.service;
 * 
 * import com.swr.swrbackend.DTO.MaterialReceipt; import
 * com.swr.swrbackend.entity.*; import com.swr.swrbackend.enums.*; import
 * com.swr.swrbackend.DTO.MaterialReceiptItem; import
 * com.swr.swrbackend.repo.QualityTestMasterRepository; import
 * com.swr.swrbackend.repo.TestObligationRepository; import
 * com.swr.swrbackend.service.TestGenerationEngineService; import
 * lombok.RequiredArgsConstructor; import lombok.extern.slf4j.Slf4j; import
 * org.springframework.stereotype.Service; import
 * org.springframework.transaction.annotation.Transactional;
 * 
 * import java.math.BigDecimal; import java.time.LocalDateTime; import
 * java.util.ArrayList; import java.util.List; import java.util.UUID;
 * 
 *//**
	 * Implements each frequency strategy from the workflow diagram: Quantity Based,
	 * Per Batch/Lot, Per Source, Weekly/Periodic, Per Structure, As Required
	 * (manual only — never auto-generated here).
	 *
	 * Every strategy follows the same shape: check coverage/history to avoid a
	 * duplicate, then create exactly one TestObligation in PENDING/PENDING status
	 * carrying full traceability back to its source event.
	 *//*
		 * @Slf4j
		 * 
		 * @Service
		 * 
		 * @RequiredArgsConstructor public class TestGenerationEngineServiceImpl
		 * implements TestGenerationEngineService {
		 * 
		 * private final QualityTestMasterRepository testMasterRepository; private final
		 * TestObligationRepository testObligationRepository;
		 * 
		 * @Override
		 * 
		 * @Transactional public List<TestObligation>
		 * generateFromMaterialReceipt(MaterialReceipt receipt) { List<TestObligation>
		 * created = new ArrayList<>();
		 * 
		 * for (MaterialReceiptItem item : receipt.getItems()) { // Only accepted /
		 * partially accepted quantities trigger tests if (item.getAcceptedQuantity() ==
		 * null || item.getAcceptedQuantity().compareTo(BigDecimal.ZERO) <= 0) {
		 * continue; }
		 * 
		 * List<QualityTestMaster> applicableTests =
		 * testMasterrepo.findByMaterialIdAndActiveTrue(item.getMaterialId());
		 * 
		 * for (QualityTestMaster master : applicableTests) { switch
		 * (master.getFrequencyBasis()) { case QUANTITY_BASED -> created.addAll(
		 * generateQuantityBased(master, receipt, item)); case PER_BATCH_LOT ->
		 * created.addAll( generatePerBatchLot(master, receipt, item)); case PER_SOURCE
		 * -> {
		 * 
		 * } default -> {
		 * 
		 * } } } } return created; }
		 * 
		 * private List<TestObligation> generateQuantityBased(QualityTestMaster master,
		 * MaterialReceipt receipt, MaterialReceiptItem item) { List<TestObligation>
		 * results = new ArrayList<>(); BigDecimal frequencyQty =
		 * master.getFrequencyQuantity(); if (frequencyQty == null ||
		 * frequencyQty.compareTo(BigDecimal.ZERO) <= 0) {
		 * log.warn("QualityTestMaster {} has no valid frequencyQuantity; skipping",
		 * master.getId()); return results; }
		 * 
		 * BigDecimal alreadyCovered =
		 * testObligationrepo.sumCoveredQuantity(master.getId(),
		 * receipt.getContractId()); BigDecimal cumulativeAfterThisReceipt =
		 * alreadyCovered.add(item.getAcceptedQuantity());
		 * 
		 * // How many whole frequency-blocks are now covered vs. before this receipt?
		 * int blocksBefore = alreadyCovered.divide(frequencyQty, 0,
		 * java.math.RoundingMode.DOWN).intValue(); int blocksAfter =
		 * cumulativeAfterThisReceipt.divide(frequencyQty, 0,
		 * java.math.RoundingMode.DOWN).intValue(); int newBlocks = blocksAfter -
		 * blocksBefore;
		 * 
		 * BigDecimal rangeStart = alreadyCovered; for (int i = 0; i < newBlocks; i++) {
		 * BigDecimal rangeEnd = rangeStart.add(frequencyQty);
		 * results.add(buildObligation(master, receipt.getProjectId(),
		 * receipt.getSectionId(), receipt.getContractId(), item.getMaterialId(),
		 * item.getMaterialName(), TestObligationSource.MATERIAL_RECEIPT,
		 * receipt.getId(), item.getBatchLotNo(), rangeStart + " - " + rangeEnd + " " +
		 * master.getFrequencyUnit(), rangeStart, rangeEnd)); rangeStart = rangeEnd; }
		 * return results; }
		 * 
		 * private List<TestObligation> generatePerBatchLot(QualityTestMaster master,
		 * MaterialReceipt receipt, MaterialReceiptItem item) { List<TestObligation>
		 * results = new ArrayList<>(); boolean alreadyTestedForBatch =
		 * testObligationRepository
		 * .existsByQualityTestMasterIdAndSourceReferenceIdAndGeneratedFrom(
		 * master.getId(), receipt.getId(), TestObligationSource.MATERIAL_RECEIPT); if
		 * (alreadyTestedForBatch) { return results; // 1 test per batch/lot already
		 * generated } results.add(buildObligation(master, receipt.getProjectId(),
		 * receipt.getSectionId(), receipt.getContractId(), item.getMaterialId(),
		 * item.getMaterialName(), TestObligationSource.MATERIAL_RECEIPT,
		 * receipt.getId(), item.getBatchLotNo(), "Batch: " + item.getBatchLotNo(),
		 * null, null)); return results; }
		 * 
		 * @Override
		 * 
		 * @Transactional public List<TestObligation> generateFromSourceApproval(Long
		 * contractId, Long sourceId, String sourceName) { List<TestObligation> created
		 * = new ArrayList<>(); List<QualityTestMaster> perSourceTests =
		 * testMasterrepo.findByMaterialGroupAndActiveTrue("SOURCE");
		 * 
		 * for (QualityTestMaster master : perSourceTests) { if
		 * (master.getFrequencyBasis() != FrequencyBasis.PER_SOURCE) continue;
		 * 
		 * boolean alreadyDone = testObligationRepository
		 * .existsByQualityTestMasterIdAndSourceReferenceIdAndGeneratedFrom(
		 * master.getId(), sourceId, TestObligationSource.SOURCE_APPROVAL); if
		 * (alreadyDone) continue; // "Test already done for source" -> No new test
		 * 
		 * created.add(buildObligation(master, null, null, contractId, null, sourceName,
		 * TestObligationSource.SOURCE_APPROVAL, sourceId, null, "Source: " +
		 * sourceName, null, null)); } return created; }
		 * 
		 * @Override
		 * 
		 * @Transactional public List<TestObligation> generateFromWeeklySchedule(Long
		 * contractId) { List<TestObligation> created = new ArrayList<>();
		 * List<QualityTestMaster> periodicTests =
		 * testMasterrepo.findByMaterialGroupAndActiveTrue("PERIODIC");
		 * 
		 * for (QualityTestMaster master : periodicTests) { if
		 * (master.getFrequencyBasis() != FrequencyBasis.WEEKLY_TIME) continue; int days
		 * = master.getPeriodDays() != null ? master.getPeriodDays() : 7; LocalDateTime
		 * periodStart = LocalDateTime.now().minusDays(days);
		 * 
		 * boolean alreadyGeneratedThisPeriod = testObligationRepository
		 * .existsForCurrentPeriod(master.getId(), contractId, periodStart); if
		 * (alreadyGeneratedThisPeriod) continue;
		 * 
		 * created.add(buildObligation(master, null, null, contractId, null, null,
		 * TestObligationSource.WEEKLY_SCHEDULE, null, null, "Week schedule (" + days +
		 * "d)", null, null)); } return created; }
		 * 
		 * @Override
		 * 
		 * @Transactional public List<TestObligation> generateFromWorkProgress(Long
		 * contractId, Long workId, BigDecimal executedQuantity) { // Same
		 * "quantity based" math, driven by executed length/area rather than received
		 * material. // Delegated to a dedicated master lookup keyed by materialGroup =
		 * "WORK". List<TestObligation> created = new ArrayList<>();
		 * List<QualityTestMaster> workTests =
		 * testMasterrepo.findByMaterialGroupAndActiveTrue("WORK");
		 * 
		 * for (QualityTestMaster master : workTests) { // Quantity, Length and Area
		 * based tests all use the same cumulative-block math, // just against a
		 * different "quantity" concept (Cum vs. running metres vs. Sqm). FrequencyBasis
		 * basis = master.getFrequencyBasis(); if (basis !=
		 * FrequencyBasis.QUANTITY_BASED && basis != FrequencyBasis.LENGTH_BASED &&
		 * basis != FrequencyBasis.AREA_BASED) continue; BigDecimal frequencyQty =
		 * master.getFrequencyQuantity(); if (frequencyQty == null ||
		 * frequencyQty.compareTo(BigDecimal.ZERO) <= 0) continue;
		 * 
		 * BigDecimal alreadyCovered =
		 * testObligationrepo.sumCoveredQuantity(master.getId(), contractId); BigDecimal
		 * cumulative = alreadyCovered.add(executedQuantity); int blocksBefore =
		 * alreadyCovered.divide(frequencyQty, 0,
		 * java.math.RoundingMode.DOWN).intValue(); int blocksAfter =
		 * cumulative.divide(frequencyQty, 0, java.math.RoundingMode.DOWN).intValue();
		 * 
		 * BigDecimal rangeStart = alreadyCovered; for (int i = 0; i < blocksAfter -
		 * blocksBefore; i++) { BigDecimal rangeEnd = rangeStart.add(frequencyQty);
		 * created.add(buildObligation(master, null, null, contractId, null, null,
		 * TestObligationSource.WORK_PROGRESS, workId, null, rangeStart + " - " +
		 * rangeEnd + " " + master.getFrequencyUnit(), rangeStart, rangeEnd));
		 * rangeStart = rangeEnd; } } return created; }
		 * 
		 * @Override
		 * 
		 * @Transactional public List<TestObligation> generateFromStructureEvent(Long
		 * contractId, Long structureId, String structureCode) { List<TestObligation>
		 * created = new ArrayList<>(); List<QualityTestMaster> structureTests =
		 * testMasterrepo.findByMaterialGroupAndActiveTrue("STRUCTURE");
		 * 
		 * for (QualityTestMaster master : structureTests) { if
		 * (master.getFrequencyBasis() != FrequencyBasis.PER_STRUCTURE) continue;
		 * 
		 * boolean alreadyDone = testObligationRepository
		 * .existsByQualityTestMasterIdAndSourceReferenceIdAndGeneratedFrom(
		 * master.getId(), structureId, TestObligationSource.STRUCTURE_FOUNDATION); if
		 * (alreadyDone) continue;
		 * 
		 * created.add(buildObligation(master, null, null, contractId, null, null,
		 * TestObligationSource.STRUCTURE_FOUNDATION, structureId, null, "Structure: " +
		 * structureCode, null, null)); } return created; }
		 * 
		 * private TestObligation buildObligation(QualityTestMaster master, Long
		 * projectId, Long sectionId, Long contractId, Long materialId, String
		 * materialName, TestObligationSource source, Long sourceReferenceId, String
		 * batchLotNo, String basisCoverage, BigDecimal quantityFrom, BigDecimal
		 * quantityTo) { TestObligation obligation = TestObligation.builder()
		 * .obligationCode("QT-" + java.time.Year.now() + "-" +
		 * UUID.randomUUID().toString().substring(0, 5).toUpperCase())
		 * .projectId(projectId) .sectionId(sectionId) .contractId(contractId)
		 * .materialId(materialId) .materialName(materialName)
		 * .qualityTestMasterId(master.getId()) .testName(master.getTestName())
		 * .generatedFrom(source) .sourceReferenceId(sourceReferenceId)
		 * .batchLotNo(batchLotNo) .obligationBasisCoverage(basisCoverage)
		 * .quantityFrom(quantityFrom) .quantityTo(quantityTo)
		 * .contractorStatus(ContractorStatus.PENDING)
		 * .engineerStatus(EngineerStatus.PENDING) .build(); return
		 * testObligationrepo.save(obligation); } }
		 */