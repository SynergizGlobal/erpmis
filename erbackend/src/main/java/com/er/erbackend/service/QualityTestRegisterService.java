package com.er.erbackend.service;

import com.er.erbackend.DTO.*;
import com.er.erbackend.entity.TestObligation;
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

    /** Contract ids that have obligations (optionally within one project). */
    List<String> distinctContractIds(String projectId);

    /** Contractor's "Quality Obligations (Required Tests)" list — Pending + Returned items. */
    List<TestObligationDTO> myPendingObligations(String contractId);

    TestObligation getById(Long id);

    /** Full detail payload for the View/Update screen and Engineer Review modal. */
    TestObligationDetailDTO getDetailById(Long id);

    /** "Create Test Obligation" button — AS_REQUIRED / manual trigger. */
    TestObligation createManualObligation(ManualTestObligationRequest request);

    /** Contractor enters test date, final result, remarks, attachments and submits. */
    TestObligation submitResult(Long obligationId, ContractorResultSubmissionRequest request);

    /** Contractor enters one 1 / 7 / 28 day stage of a Cube Compressive Strength record. */
    TestObligationDetailDTO saveStage(Long obligationId, Long stageId, StageResultRequest request);

    /** Engineer decision: Approve / Return for Correction / Raise NCR or Observation. */
    TestObligation reviewResult(Long obligationId, EngineerReviewRequest request);

    /** Creates a new obligation linked back to the original, for the retest workflow. */
    TestObligation createRetest(Long originalObligationId, String createdBy);

    /** Attaches an already-uploaded file (path from the upload endpoint) to a test obligation. Returns the saved row so callers can report its id. */
    com.er.erbackend.entity.TestObligationAttachment attachFile(Long obligationId, String fileName, String filePath, Long fileSizeKb, String uploadedBy);

    /**
     * Same as attachFile(...) above, with optional geotagging (spec Slide
     * 60). latitude/longitude/capturedAt are all nullable — pass null for
     * any/all of them when the browser didn't capture GPS. A separate
     * overload rather than changing the existing signature, so the current
     * upload endpoint/controller keeps working unchanged until the frontend
     * starts sending coordinates.
     */
    com.er.erbackend.entity.TestObligationAttachment attachFile(Long obligationId, String fileName, String filePath,
            Long fileSizeKb, String uploadedBy, java.math.BigDecimal latitude, java.math.BigDecimal longitude,
            java.time.LocalDateTime capturedAt);

    /**
     * Removes a wrongly-uploaded attachment. Only allowed while the
     * obligation's contractorStatus is still PENDING or RETURNED (i.e.
     * before the contractor has actually submitted this round's result) —
     * once SUBMITTED, attachments become part of the audit trail and are
     * no longer deletable, matching "Replacement/additional attachments
     * after Return for Correction are retained in history." Returns the
     * deleted row's file path so the caller can also remove the physical
     * file (this service layer doesn't know the upload directory).
     */
    String deleteAttachment(Long obligationId, Long attachmentId);
}