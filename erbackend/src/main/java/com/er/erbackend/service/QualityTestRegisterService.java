package com.er.erbackend.service;

import com.er.erbackend.DTO.*;
import com.er.erbackend.entity.TestObligation;
import org.springframework.data.domain.Pageable;

import java.util.List;
import java.util.Map;

public interface QualityTestRegisterService {

    PagedResponse<TestObligationDTO> search(String projectId, Long sectionId, String contractId,
                                             String materialCode, String testStatus, String searchText,
                                             java.time.LocalDate dateFrom, java.time.LocalDate dateTo,
                                             java.util.Set<String> allowedContractIds,
                                             Pageable pageable);

    Map<String, String> distinctMaterialsForContract(String contractId);

    List<String> distinctContractIds(String projectId);

    List<TestObligationDTO> myPendingObligations(String contractId);

    TestObligation getById(Long id);

    TestObligationDetailDTO getDetailById(Long id);

    TestObligation createManualObligation(ManualTestObligationRequest request);

    TestObligation submitResult(Long obligationId, ContractorResultSubmissionRequest request);

    TestObligationDetailDTO saveStage(Long obligationId, Long stageId, StageResultRequest request);

    TestObligation reviewResult(Long obligationId, EngineerReviewRequest request);

    TestObligation createRetest(Long originalObligationId, String createdBy);

    com.er.erbackend.entity.TestObligationAttachment attachFile(Long obligationId, String fileName, String filePath, Long fileSizeKb, String uploadedBy);


    com.er.erbackend.entity.TestObligationAttachment attachFile(Long obligationId, String fileName, String filePath,
            Long fileSizeKb, String uploadedBy, java.math.BigDecimal latitude, java.math.BigDecimal longitude,
            java.time.LocalDateTime capturedAt);

    String deleteAttachment(Long obligationId, Long attachmentId);
}