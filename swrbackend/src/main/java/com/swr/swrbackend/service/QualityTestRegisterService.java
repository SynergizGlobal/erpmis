package com.swr.swrbackend.service;

import com.swr.swrbackend.DTO.*;
import com.swr.swrbackend.entity.TestObligation;
import org.springframework.data.domain.Pageable;

import java.util.List;
import java.util.Map;

public interface QualityTestRegisterService {

    /** Paginated, filterable Quality Test Register grid. Any filter param may be null. */
    PagedResponse<TestObligationDTO> search(String projectId, Long sectionId, String contractId,
                                             String materialCode, String testStatus, String searchText,
                                             java.time.LocalDate dateFrom, java.time.LocalDate dateTo,
                                             Pageable pageable);

    /** Distinct materials already generated for a contract, for the filter dropdown: materialCode -> name. */
    Map<String, String> distinctMaterialsForContract(String contractId);

    /** Contractor's "Quality Obligations (Required Tests)" list — Pending + Returned items. */
    List<TestObligationDTO> myPendingObligations(String contractId);

    TestObligation getById(Long id);

    /** Full detail payload for the View/Update screen and Engineer Review modal. */
    TestObligationDetailDTO getDetailById(Long id);

    /** "Create Test Obligation" button — AS_REQUIRED / manual trigger. */
    TestObligation createManualObligation(ManualTestObligationRequest request);

    /** Contractor enters test date, final result, remarks, attachments and submits. */
    TestObligation submitResult(Long obligationId, ContractorResultSubmissionRequest request);

    /** Engineer decision: Approve / Return for Correction / Raise NCR or Observation. */
    TestObligation reviewResult(Long obligationId, EngineerReviewRequest request);

    /** Creates a new obligation linked back to the original, for the retest workflow. */
    TestObligation createRetest(Long originalObligationId, String createdBy);

    /** Attaches an already-uploaded file (path from the upload endpoint) to a test obligation. Returns the saved row so callers can report its id. */
    com.swr.swrbackend.entity.TestObligationAttachment attachFile(Long obligationId, String fileName, String filePath, Long fileSizeKb, String uploadedBy);
}