package com.swr.swrbackend.service;

import com.swr.swrbackend.DTO.ManualNcrRequest;
import com.swr.swrbackend.DTO.NcrObservationDTO;
import com.swr.swrbackend.entity.NcrObservation;
import org.springframework.data.domain.Pageable;

import java.util.List;

public interface NcrObservationService {

    List<NcrObservationDTO> search(String projectId, String contractId, String ncrType, String severity,
                                    String status, Pageable pageable);

    List<NcrObservation> getByTestObligation(Long testObligationId);

    NcrObservation getById(Long id);

    NcrObservation createManual(ManualNcrRequest request);

    NcrObservation submitCorrectiveAction(Long ncrId, String correctiveAction, String evidencePath, String submittedBy);


    NcrObservation verifyCorrectiveAction(Long ncrId, boolean approved, String verificationRemarks, String verifiedBy);

    com.swr.swrbackend.entity.NcrAttachment attachFile(Long ncrId, String attachmentStage, String fileName, String filePath, Long fileSizeKb, String uploadedBy);


    com.swr.swrbackend.entity.NcrAttachment attachFile(Long ncrId, String attachmentStage, String fileName, String filePath,
            Long fileSizeKb, String uploadedBy, java.math.BigDecimal latitude, java.math.BigDecimal longitude,
            java.time.LocalDateTime capturedAt);

    List<com.swr.swrbackend.entity.NcrAttachment> listAttachments(Long ncrId, String attachmentStage);
}