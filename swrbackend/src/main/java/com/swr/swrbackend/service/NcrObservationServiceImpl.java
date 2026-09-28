package com.swr.swrbackend.service;

import com.swr.swrbackend.DTO.ManualNcrRequest;
import com.swr.swrbackend.DTO.NcrObservationDTO;
import com.swr.swrbackend.entity.NcrObservation;
import com.swr.swrbackend.entity.TestObligation;
import com.swr.swrbackend.enums.EngineerStatus;
import com.swr.swrbackend.enums.NcrStatus;
import com.swr.swrbackend.enums.NcrType;
import com.swr.swrbackend.enums.Severity;
import com.swr.swrbackend.repo.NcrObservationRepository;
import com.swr.swrbackend.repo.NcrObservationSpecifications;
import com.swr.swrbackend.repo.TestObligationRepository;
import com.swr.swrbackend.service.NcrObservationService;
import com.swr.swrbackend.service.QualityTestRegisterService;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class NcrObservationServiceImpl implements NcrObservationService {

    private final NcrObservationRepository ncrObservationrepo;
    private final TestObligationRepository testObligationrepo;
    private final QualityTestRegisterService qualityTestRegisterService;
    private final com.swr.swrbackend.repo.NcrAttachmentRepository ncrAttachmentrepo;
    private final QualityNotificationService notificationService;
    private final IUserService userService;

    /** Same lookup as QualityTestRegisterServiceImpl — see its Javadoc for the getEmail() accessor-name assumption. */
    private String resolveEmail(String userCode) {
        if (userCode == null || userCode.isBlank()) return null;
        return userService.findById(userCode)
                .map(com.swr.swrbackend.entity.User::getEmailId)
                .orElse(null);
    }

    @Override
    public List<NcrObservationDTO> search(String projectId, String contractId, String ncrType, String severity,
                                           String status, Pageable pageable) {
        Specification<NcrObservation> spec = Specification.where(NcrObservationSpecifications.projectId(projectId))
                .and(NcrObservationSpecifications.contractId(contractId))
                .and(NcrObservationSpecifications.ncrType(ncrType))
                .and(NcrObservationSpecifications.severity(severity))
                .and(NcrObservationSpecifications.status(status));

        Page<NcrObservation> page = ncrObservationrepo.findAll(spec, pageable);
        return page.getContent().stream().map(this::toDto).collect(Collectors.toList());
    }

    private NcrObservationDTO toDto(NcrObservation n) {
        return NcrObservationDTO.builder()
                .id(n.getId())
                .ncrCode(n.getNcrCode())
                .ncrType(n.getNcrType())
                .severity(n.getSeverity())
                .description(n.getDescription())
                .location(n.getLocation())
                .testObligationId(n.getTestObligationId())
                .sourceType(n.getSourceType())
                .status(n.getStatus())
                .overdue(n.isOverdue())
                .raisedDate(n.getRaisedDate())
                .targetClosureDate(n.getTargetClosureDate())
                .projectId(n.getProjectId())
                .sectionId(n.getSectionId())
                .contractId(n.getContractId())
                .materialReceiptId(n.getMaterialReceiptId())
                .responsibleContractorId(n.getResponsibleContractorId())
                .build();
    }

    @Override
    public List<NcrObservation> getByTestObligation(Long testObligationId) {
        return ncrObservationrepo.findByTestObligationId(testObligationId);
    }

    @Override
    public NcrObservation getById(Long id) {
        return ncrObservationrepo.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("NCR/Observation not found: " + id));
    }

    @Override
    @Transactional
    public NcrObservation createManual(ManualNcrRequest request) {
        NcrType type = NcrType.valueOf(request.getNcrType().toUpperCase());
        if (type == NcrType.NCR && (request.getApplicableRequirement() == null || request.getApplicableRequirement().isBlank())) {
            throw new IllegalArgumentException("Applicable Requirement is mandatory for an NCR.");
        }

        NcrObservation ncr = NcrObservation.builder()
                .ncrCode("NCR-" + java.time.Year.now() + "-" + UUID.randomUUID().toString().substring(0, 5).toUpperCase())
                .ncrType(type)
                .severity(Severity.valueOf(request.getSeverity().toUpperCase()))
                .description(request.getDescription())
                .applicableRequirement(request.getApplicableRequirement())
                .projectId(request.getProjectId())
                .sectionId(request.getSectionId())
                .contractId(request.getContractId())
                .location(request.getLocation())
                .sourceType("MANUAL")
                .raisedBy(request.getRaisedBy())
                .raisedDate(request.getRaisedDate())
                .responsibleContractorId(request.getResponsibleContractorId())
                .correctiveActionRequired(request.getCorrectiveActionRequired())
                .targetClosureDate(request.getTargetClosureDate())
                .status(NcrStatus.OPEN)
                .build();

        NcrObservation saved = ncrObservationrepo.save(ncr);
        notificationService.notifyNcrRaised(
                resolveEmail(saved.getResponsibleContractorId()), saved.getNcrCode(), saved.getDescription(), buildContext(saved));
        return saved;
    }

    @Override
    @Transactional
    public NcrObservation submitCorrectiveAction(Long ncrId, String correctiveAction, String evidencePath, String submittedBy) {
        NcrObservation ncr = getById(ncrId);
        ncr.setCorrectiveActionTaken(correctiveAction);
        ncr.setSubmittedBy(submittedBy);
        ncr.setSubmittedOn(LocalDateTime.now());
        ncr.setStatus(NcrStatus.ACTION_SUBMITTED);
        // evidencePath is persisted as an NcrAttachment by the controller's upload endpoint,
        // which is called ahead of this submit — kept here as a no-op parameter for callers
        // that still pass a single path directly.
        NcrObservation saved = ncrObservationrepo.save(ncr);
        notificationService.notifyCorrectiveActionSubmitted(resolveEmail(ncr.getRaisedBy()), ncr.getNcrCode(), buildContext(ncr));
        return saved;
    }

    @Override
    @Transactional
    public NcrObservation verifyCorrectiveAction(Long ncrId, boolean approved, String verificationRemarks, String verifiedBy) {
        NcrObservation ncr = getById(ncrId);
        ncr.setVerifiedBy(verifiedBy);
        ncr.setVerifiedOn(LocalDateTime.now());
        ncr.setVerificationRemarks(verificationRemarks);

        if (approved) {
            ncr.setStatus(NcrStatus.CLOSED);
            // Per spec: "Do not overwrite an original failed/non-conforming
            // test after NCR is raised" and "original failed test remains
            // unchanged" — closing the NCR does NOT touch the original
            // TestObligation's status at all. Only the separate retest
            // obligation (created via createRetest, reviewed independently)
            // ever carries an Approved outcome.
        } else {
            // "Return for Further Action" — engineer remarks are mandatory here.
            if (verificationRemarks == null || verificationRemarks.isBlank()) {
                throw new IllegalArgumentException("Verification remarks are mandatory when returning for further action.");
            }
            ncr.setStatus(NcrStatus.RETURNED);
            if (ncr.getTestObligationId() != null) {
                TestObligation retest = qualityTestRegisterService.createRetest(ncr.getTestObligationId(), verifiedBy);
                ncr.setRetestObligationId(retest.getId());
            }
        }

        NcrObservation saved = ncrObservationrepo.save(ncr);

        if (approved) {
            notificationService.notifyNcrClosed(resolveEmail(ncr.getResponsibleContractorId()), ncr.getNcrCode(), buildContext(ncr));
        } else {
            notificationService.notifyReturnedForFurtherAction(
                    resolveEmail(ncr.getResponsibleContractorId()), ncr.getNcrCode(), verificationRemarks, buildContext(ncr));
        }

        return saved;
    }

    /** Enriches the notification email with real Test/Material/Project/Contract details, pulling from the linked TestObligation when one exists. */
    private NotificationContext buildContext(NcrObservation ncr) {
        NotificationContext.NotificationContextBuilder builder = NotificationContext.builder()
                .projectId(ncr.getProjectId())
                .contractId(ncr.getContractId());
        if (ncr.getTestObligationId() != null) {
            testObligationrepo.findById(ncr.getTestObligationId()).ifPresent(o -> builder
                    .testName(o.getTestName())
                    .materialName(o.getMaterialName())
                    .batchLotNo(o.getBatchLotNo()));
        }
        return builder.build();
    }

    @Override
    @Transactional
    public com.swr.swrbackend.entity.NcrAttachment attachFile(Long ncrId, String attachmentStage, String fileName, String filePath, Long fileSizeKb, String uploadedBy) {
        // Validate the NCR exists before linking the attachment to it.
        getById(ncrId);
        com.swr.swrbackend.entity.NcrAttachment attachment = com.swr.swrbackend.entity.NcrAttachment.builder()
                .ncrObservationId(ncrId)
                .attachmentStage(attachmentStage)
                .fileName(fileName)
                .filePath(filePath)
                .fileSizeKb(fileSizeKb)
                .uploadedBy(uploadedBy)
                .build();
        return ncrAttachmentrepo.save(attachment);
    }

    @Override
    public java.util.List<com.swr.swrbackend.entity.NcrAttachment> listAttachments(Long ncrId, String attachmentStage) {
        java.util.List<com.swr.swrbackend.entity.NcrAttachment> all = ncrAttachmentrepo.findByNcrObservationId(ncrId);
        if (attachmentStage == null || attachmentStage.isBlank()) {
            return all;
        }
        return all.stream()
                .filter(a -> attachmentStage.equals(a.getAttachmentStage()))
                .collect(java.util.stream.Collectors.toList());
    }
}