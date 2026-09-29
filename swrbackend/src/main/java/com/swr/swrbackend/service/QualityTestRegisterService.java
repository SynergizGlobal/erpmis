package com.swr.swrbackend.service;

import com.swr.swrbackend.DTO.*;
import com.swr.swrbackend.entity.TestObligation;
import org.springframework.data.domain.Pageable;

import java.util.List;
import java.util.Map;

public interface QualityTestRegisterService {

    PagedResponse<TestObligationDTO> search(String projectId, Long sectionId, String contractId,
                                             String materialCode, String testStatus, String searchText,
                                             java.time.LocalDate dateFrom, java.time.LocalDate dateTo,
                                             Pageable pageable);

    Map<String, String> distinctMaterialsForContract(String contractId);

    List<TestObligationDTO> myPendingObligations(String contractId);

    TestObligation getById(Long id);

    TestObligationDetailDTO getDetailById(Long id);

    TestObligation createManualObligation(ManualTestObligationRequest request);

    TestObligation submitResult(Long obligationId, ContractorResultSubmissionRequest request);

    TestObligation reviewResult(Long obligationId, EngineerReviewRequest request);

    TestObligation createRetest(Long originalObligationId, String createdBy);

    com.swr.swrbackend.entity.TestObligationAttachment attachFile(Long obligationId, String fileName, String filePath, Long fileSizeKb, String uploadedBy);


    com.swr.swrbackend.entity.TestObligationAttachment attachFile(Long obligationId, String fileName, String filePath,
            Long fileSizeKb, String uploadedBy, java.math.BigDecimal latitude, java.math.BigDecimal longitude,
            java.time.LocalDateTime capturedAt);


    String deleteAttachment(Long obligationId, Long attachmentId);
}