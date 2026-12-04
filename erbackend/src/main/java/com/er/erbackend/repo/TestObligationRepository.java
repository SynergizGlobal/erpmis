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

    boolean existsByQualityTestMasterIdAndSourceReferenceIdAndGeneratedFrom(
            Long qualityTestMasterId, Long sourceReferenceId, TestObligationSource generatedFrom);

    @Query("select case when count(t) > 0 then true else false end from TestObligation t " +
           "where t.qualityTestMasterId = :masterId and t.contractId = :contractId " +
           "and t.createdAt >= :periodStart")
    boolean existsForCurrentPeriod(@Param("masterId") Long masterId,
                                    @Param("contractId") String contractId,
                                    @Param("periodStart") java.time.LocalDateTime periodStart);

    @Query("select coalesce(sum(t.quantityTo - t.quantityFrom), 0) from TestObligation t " +
           "where t.qualityTestMasterId = :masterId and t.contractId = :contractId")
    java.math.BigDecimal sumCoveredQuantity(@Param("masterId") Long masterId,
                                             @Param("contractId") String contractId);

    List<TestObligation> findByRequiredByDateBeforeAndContractorStatus(LocalDate date, ContractorStatus contractorStatus);

    boolean existsByQualityTestMasterIdAndContractIdAndBatchLotNo(Long qualityTestMasterId, String contractId, String batchLotNo);

    boolean existsByQualityTestMasterIdAndContractIdAndSourceKey(Long qualityTestMasterId, String contractId, String sourceKey);

    @Query("select distinct t.materialCode, t.materialName from TestObligation t " +
           "where t.contractId = :contractId and t.materialCode is not null")
    List<Object[]> findDistinctMaterialsByContract(@Param("contractId") String contractId);

    List<TestObligation> findByContractIdAndContractorStatusIn(String contractId, List<ContractorStatus> statuses);


    List<TestObligation> findByContractorStatusAndEngineerStatusAndSubmittedOnBefore(
            ContractorStatus contractorStatus, EngineerStatus engineerStatus, java.time.LocalDateTime cutoff);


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

    @Query("select distinct t.contractId from TestObligation t " +
           "where (:projectId is null or t.projectId = :projectId) order by t.contractId")
    List<String> findDistinctContractIds(@Param("projectId") String projectId);

    boolean existsByQualityTestMasterIdAndRfiId(Long qualityTestMasterId, Long rfiId);

    @Query("select distinct t.qualityTestMasterId, t.materialName from TestObligation t " +
           "where t.contractId = :contractId and t.materialName is not null")
    List<Object[]> findMaterialNamesByMaster(@Param("contractId") String contractId);
}