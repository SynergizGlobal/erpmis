package com.er.erbackend.repo;

import com.er.erbackend.entity.TestObligation;
import com.er.erbackend.enums.ContractorStatus;
import com.er.erbackend.enums.EngineerStatus;
import com.er.erbackend.enums.TestObligationSource;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface TestObligationRepository extends JpaRepository<TestObligation, Long>,
        JpaSpecificationExecutor<TestObligation> {

    Optional<TestObligation> findByObligationCode(String obligationCode);

    List<TestObligation> findByProjectIdOrderByCreatedAtDesc(String projectId);

    List<TestObligation> findByContractId(String contractId);

    List<TestObligation> findBySourceReferenceIdAndGeneratedFrom(Long sourceReferenceId, TestObligationSource generatedFrom);

    List<TestObligation> findByEngineerStatus(EngineerStatus engineerStatus);

    List<TestObligation> findByContractorStatus(ContractorStatus contractorStatus);

    /** Used by the PER_SOURCE strategy: has this source already been tested for this test master? */
    boolean existsByQualityTestMasterIdAndSourceReferenceIdAndGeneratedFrom(
            Long qualityTestMasterId, Long sourceReferenceId, TestObligationSource generatedFrom);

    /** Used by the WEEKLY_TIME strategy: has an obligation already been generated in this window? */
    @Query("select case when count(t) > 0 then true else false end from TestObligation t " +
           "where t.qualityTestMasterId = :masterId and t.contractId = :contractId " +
           "and t.createdAt >= :periodStart")
    boolean existsForCurrentPeriod(@Param("masterId") Long masterId,
                                    @Param("contractId") String contractId,
                                    @Param("periodStart") java.time.LocalDateTime periodStart);

    /** Used by the QUANTITY_BASED strategy: total accepted quantity already covered by generated obligations */
    @Query("select coalesce(sum(t.quantityTo - t.quantityFrom), 0) from TestObligation t " +
           "where t.qualityTestMasterId = :masterId and t.contractId = :contractId")
    java.math.BigDecimal sumCoveredQuantity(@Param("masterId") Long masterId,
                                             @Param("contractId") String contractId);

    List<TestObligation> findByRequiredByDateBeforeAndContractorStatus(LocalDate date, ContractorStatus contractorStatus);

    /** Used by the PER_BATCH_LOT strategy: has this exact batch/lot already been tested under this test master? */
    boolean existsByQualityTestMasterIdAndContractIdAndBatchLotNo(Long qualityTestMasterId, String contractId, String batchLotNo);

    /** Used by the PER_SOURCE / PER_STRUCTURE strategies: has this specific source/structure already been tested under this test master? */
    boolean existsByQualityTestMasterIdAndContractIdAndSourceKey(Long qualityTestMasterId, String contractId, String sourceKey);

    /** Feeds the "Material / Test Type" filter dropdown on the register page. */
    @Query("select distinct t.materialCode, t.materialName from TestObligation t " +
           "where t.contractId = :contractId and t.materialCode is not null")
    List<Object[]> findDistinctMaterialsByContract(@Param("contractId") String contractId);

    /** Contractor's "Quality Obligations (Required Tests)" list — pending/returned items assigned to their contract. */
    List<TestObligation> findByContractIdAndContractorStatusIn(String contractId, List<ContractorStatus> statuses);

    /**
     * "Review overdue" scheduled job: results submitted by the Contractor
     * but still awaiting Engineer review after the configured overdue
     * threshold (submittedOn cutoff is "now minus N days", computed by the
     * caller).
     */
    List<TestObligation> findByContractorStatusAndEngineerStatusAndSubmittedOnBefore(
            ContractorStatus contractorStatus, EngineerStatus engineerStatus, java.time.LocalDateTime cutoff);

    /**
     * Quality Control Tests Summary report. One row per Quality Test Master:
     * [masterId, prevPerformed, prevPassed, prevFailed, curPerformed, curPassed, curFailed]
     * counted by test_date (up to :to), only for results the Contractor has
     * submitted. Passed = Engineer APPROVED, Failed = NCR_RAISED. Returned
     * results are not counted (they go back to the Contractor for retest).
     */
    @Query("select t.qualityTestMasterId, " +
           "sum(case when t.testDate < :from then 1 else 0 end), " +
           "sum(case when t.testDate < :from and t.engineerStatus = com.er.erbackend.enums.EngineerStatus.APPROVED then 1 else 0 end), " +
           "sum(case when t.testDate < :from and t.engineerStatus = com.er.erbackend.enums.EngineerStatus.NCR_RAISED then 1 else 0 end), " +
           "sum(case when t.testDate >= :from then 1 else 0 end), " +
           "sum(case when t.testDate >= :from and t.engineerStatus = com.er.erbackend.enums.EngineerStatus.APPROVED then 1 else 0 end), " +
           "sum(case when t.testDate >= :from and t.engineerStatus = com.er.erbackend.enums.EngineerStatus.NCR_RAISED then 1 else 0 end) " +
           "from TestObligation t " +
           "where t.contractId = :contractId " +
           "and t.contractorStatus = com.er.erbackend.enums.ContractorStatus.SUBMITTED " +
           "and t.testDate is not null and t.testDate <= :to " +
           "group by t.qualityTestMasterId")
    List<Object[]> summarizeByMaster(@Param("contractId") String contractId,
                                     @Param("from") LocalDate from,
                                     @Param("to") LocalDate to);

    /** Contracts that actually have test obligations - feeds the Contract filter on the register and the summary report. */
    @Query("select distinct t.contractId from TestObligation t " +
           "where (:projectId is null or t.projectId = :projectId) order by t.contractId")
    List<String> findDistinctContractIds(@Param("projectId") String projectId);

    /** RFI trigger dedup: has this RFI already produced this test? */
    boolean existsByQualityTestMasterIdAndRfiId(Long qualityTestMasterId, Long rfiId);

    /** Material description shown as the section title in the summary report. */
    @Query("select distinct t.qualityTestMasterId, t.materialName from TestObligation t " +
           "where t.contractId = :contractId and t.materialName is not null")
    List<Object[]> findMaterialNamesByMaster(@Param("contractId") String contractId);
}