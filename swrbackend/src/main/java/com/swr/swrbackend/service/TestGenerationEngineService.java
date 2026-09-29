package com.swr.swrbackend.service;

import com.swr.swrbackend.entity.TestObligation;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;


public interface TestGenerationEngineService {


    List<TestObligation> generateForMaterialReceipt(
            String projectId, Long sectionId, String contractId,
            String materialCode, String materialName,
            String batchLotNo, BigDecimal cumulativeQuantityReceived,
            Long sourceReferenceId, String sourceKey);


    List<TestObligation> generateForWorkProgress(
            String projectId, Long sectionId, String contractId,
            String activityOrMaterialGroup,
            BigDecimal cumulativeExecutedLengthOrArea,
            Long sourceReferenceId);


    List<TestObligation> generateForStructureEvent(
            String projectId, Long sectionId, String contractId,
            String structureOrMaterialGroup, String structureKey,
            Long sourceReferenceId);


    List<TestObligation> generateDueWeeklyObligations(LocalDate asOf);
}