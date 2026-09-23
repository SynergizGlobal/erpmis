package com.swr.swrbackend.service;

import com.swr.swrbackend.DTO.ManualNcrRequest;
import com.swr.swrbackend.DTO.NcrObservationDTO;
import com.swr.swrbackend.entity.NcrObservation;
import org.springframework.data.domain.Pageable;

import java.util.List;

public interface NcrObservationService {

    /** Filterable NCR / Observation register grid. */
    List<NcrObservationDTO> search(String projectId, String contractId, String ncrType, String severity,
                                    String status, Pageable pageable);

    List<NcrObservation> getByTestObligation(Long testObligationId);

    NcrObservation getById(Long id);

    /** Authorized Engineer/PMC raises an NCR/Observation with no originating PMIS transaction. */
    NcrObservation createManual(ManualNcrRequest request);

    /** Contractor submits corrective action + evidence against an NCR/Observation. Status -> Action Submitted. */
    NcrObservation submitCorrectiveAction(Long ncrId, String correctiveAction, String evidencePath, String submittedBy);

    /**
     * Engineer verifies the corrective action. If verified, closes the NCR and
     * (when linked) sets the originating Test Obligation's Engineer Status to
     * Approved. If more action is required, status -> Returned and a retest
     * Test Obligation is created linked back to both the original test and this NCR.
     */
    NcrObservation verifyCorrectiveAction(Long ncrId, boolean approved, String verificationRemarks, String verifiedBy);

    /** Attaches an already-uploaded file (path from the upload endpoint) to an NCR/Observation. Returns the saved row so callers can report its id. */
    com.swr.swrbackend.entity.NcrAttachment attachFile(Long ncrId, String attachmentStage, String fileName, String filePath, Long fileSizeKb, String uploadedBy);
}