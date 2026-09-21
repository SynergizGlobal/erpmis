package com.swr.swrbackend.service;

import com.swr.swrbackend.DTO.*;
import com.swr.swrbackend.entity.NcrObservation;
import com.swr.swrbackend.entity.QualityTestMaster;
import com.swr.swrbackend.entity.TestObligation;
import com.swr.swrbackend.entity.TestObligationAttachment;
import com.swr.swrbackend.enums.*;
import com.swr.swrbackend.repo.NcrObservationRepository;
import com.swr.swrbackend.repo.QualityTestMasterValueRepository;
import com.swr.swrbackend.repo.TestObligationAttachmentRepository;
import com.swr.swrbackend.repo.TestObligationRepository;
import com.swr.swrbackend.repo.TestObligationSpecifications;
import com.swr.swrbackend.service.QualityTestRegisterService;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class QualityTestRegisterServiceImpl implements QualityTestRegisterService {

	private final TestObligationRepository testObligationrepo;
	private final QualityTestMasterValueRepository qualityTestMasterrepo;
	private final NcrObservationRepository ncrObservationrepo;
	private final TestObligationAttachmentRepository attachmentrepo;
	private final com.swr.swrbackend.repo.BlockSectionRepository blockSectionrepo;

    @Override
    public PagedResponse<TestObligationDTO> search(String projectId, Long sectionId, String contractId, String materialCode,
                                                     String testStatus, String searchText,
                                                     LocalDate dateFrom, LocalDate dateTo, Pageable pageable) {
        Specification<TestObligation> spec = Specification.where(TestObligationSpecifications.projectId(projectId))
                .and(TestObligationSpecifications.sectionId(sectionId))
                .and(TestObligationSpecifications.contractId(contractId))
                .and(TestObligationSpecifications.materialCode(materialCode))
                .and(TestObligationSpecifications.testStatus(testStatus))
                .and(TestObligationSpecifications.searchText(searchText))
                .and(TestObligationSpecifications.requiredByDateFrom(dateFrom))
                .and(TestObligationSpecifications.requiredByDateTo(dateTo));

        Page<TestObligation> page = testObligationrepo.findAll(spec, pageable);

        return PagedResponse.<TestObligationDTO>builder()
                .data(page.getContent().stream().map(this::toDto).collect(Collectors.toList()))
                .currentPage(page.getNumber())
                .pageSize(page.getSize())
                .totalRecords(page.getTotalElements())
                .totalPages(page.getTotalPages())
                .build();
    }

    @Override
    public Map<String, String> distinctMaterialsForContract(String contractId) {
        Map<String, String> result = new LinkedHashMap<>();
        for (Object[] row : testObligationrepo.findDistinctMaterialsByContract(contractId)) {
            if (row[0] != null) {
                result.put((String) row[0], (String) row[1]);
            }
        }
        return result;
    }

    @Override
    public List<TestObligationDTO> myPendingObligations(String contractId) {
        List<TestObligation> pending = testObligationrepo.findByContractIdAndContractorStatusIn(
                contractId, List.of(ContractorStatus.PENDING));
        return pending.stream().map(this::toDto).collect(Collectors.toList());
    }

    private TestObligationDTO toDto(TestObligation o) {
        QualityTestMaster master = qualityTestMasterrepo.findById(o.getQualityTestMasterId()).orElse(null);

        String sectionDisplay = null;
        if (o.getSectionId() != null) {
            sectionDisplay = blockSectionrepo.findById(o.getSectionId())
                    .map(com.swr.swrbackend.entity.BlockSection::getSection)
                    .filter(name -> name != null && !name.isBlank())
                    // Fall back to the raw id (not blank) when the section has no
                    // name set in block_section, matching how Project/Contract
                    // consistently show the raw code when a name can't be resolved.
                    .orElse(String.valueOf(o.getSectionId()));
        }

        return TestObligationDTO.builder()
                .id(o.getId())
                .obligationCode(o.getObligationCode())
                .projectId(o.getProjectId())
                .contractId(o.getContractId())
                .sectionName(sectionDisplay)
                .materialCode(o.getMaterialCode())
                .materialName(o.getMaterialName())
                .testName(o.getTestName())
                .frequencyBasis(master != null && master.getFrequencyBasis() != null ? master.getFrequencyBasis().name() : null)
                .generatedFrom(o.getGeneratedFrom())
                .obligationBasisCoverage(o.getObligationBasisCoverage())
                .requiredByDate(o.getRequiredByDate())
                .contractorStatus(o.getContractorStatus())
                .engineerStatus(o.getEngineerStatus())
                .batchLotNo(o.getBatchLotNo())
                .quantityFrom(o.getQuantityFrom())
                .quantityTo(o.getQuantityTo())
                .build();
    }

    @Override
    public TestObligation getById(Long id) {
        return testObligationrepo.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Test Obligation not found: " + id));
    }

    @Override
    public TestObligationDetailDTO getDetailById(Long id) {
        TestObligation o = getById(id);
        QualityTestMaster master = qualityTestMasterrepo.findById(o.getQualityTestMasterId()).orElse(null);

        List<TestObligationDetailDTO.AttachmentDTO> attachments = attachmentrepo
                .findByTestObligationId(o.getId()).stream()
                .map(a -> TestObligationDetailDTO.AttachmentDTO.builder()
                        .id(a.getId())
                        .fileName(a.getFileName())
                        .filePath(a.getFilePath())
                        .fileSizeKb(a.getFileSizeKb())
                        .build())
                .collect(Collectors.toList());

        return TestObligationDetailDTO.builder()
                .id(o.getId())
                .obligationCode(o.getObligationCode())
                .materialName(o.getMaterialName())
                .batchLotNo(o.getBatchLotNo())
                .testName(o.getTestName())
                .testMethodStandard(master != null ? master.getTestMethodStandard() : null)
                .acceptanceCriteria(master != null ? master.getAcceptanceCriteria() : null)
                .generatedFrom(o.getGeneratedFrom())
                .obligationBasisCoverage(o.getObligationBasisCoverage())
                .requiredByDate(o.getRequiredByDate())
                .contractorStatus(o.getContractorStatus())
                .testDate(o.getTestDate())
                .finalResult(o.getFinalResult())
                .contractorRemarks(o.getContractorRemarks())
                .submittedOn(o.getSubmittedOn())
                .engineerStatus(o.getEngineerStatus())
                .reviewDate(o.getReviewDate())
                .reviewComments(o.getReviewComments())
                .ncrObservationId(o.getNcrObservationId())
                .quantityFrom(o.getQuantityFrom())
                .quantityTo(o.getQuantityTo())
                .retestOfObligationId(o.getRetestOfObligationId())
                .attachments(attachments)
                .build();
    }

    @Override
    @Transactional
    public TestObligation createManualObligation(ManualTestObligationRequest request) {
        QualityTestMaster master = qualityTestMasterrepo.findById(request.getQualityTestMasterId())
                .orElseThrow(() -> new EntityNotFoundException("Quality Test Master not found: " + request.getQualityTestMasterId()));

        TestObligation obligation = TestObligation.builder()
                .obligationCode("QT-" + java.time.Year.now() + "-" + UUID.randomUUID().toString().substring(0, 5).toUpperCase())
                .projectId(request.getProjectId())
                .sectionId(request.getSectionId())
                .contractId(request.getContractId())
                .materialCode(request.getMaterialCode())
                .materialName(request.getMaterialName())
                .qualityTestMasterId(master.getId())
                .testName(master.getTestName())
                .generatedFrom(TestObligationSource.MANUAL)
                .testScope(request.getTestScope())
                .scopeReference(request.getScopeReference())
                .reason(request.getReason())
                .instructionReference(request.getInstructionReference())
                .remarks(request.getRemarks())
                .batchLotNo(request.getBatchLotNo())
                // "Location / Chainage" from the wizard and the older free-text
                // "Obligation Basis / Coverage" both describe the same concept
                // (e.g. "Pile P-104") — prefer whichever was actually provided.
                .obligationBasisCoverage(request.getLocationChainage() != null && !request.getLocationChainage().isBlank()
                        ? request.getLocationChainage() : request.getObligationBasisCoverage())
                .requiredByDate(request.getRequiredByDate())
                .contractorStatus(ContractorStatus.PENDING)
                .engineerStatus(EngineerStatus.PENDING)
                .build();

        return testObligationrepo.save(obligation);
    }

    @Override
    @Transactional
    public TestObligation submitResult(Long obligationId, ContractorResultSubmissionRequest request) {
        TestObligation obligation = getById(obligationId);

        // "Submit is blocked until attachments are uploaded" when the Quality Test Master
        // configures a mandatory attachment profile for this test.
        QualityTestMaster master = qualityTestMasterrepo.findById(obligation.getQualityTestMasterId()).orElse(null);
        boolean attachmentsRequired = master != null && master.getMandatoryAttachments() != null
                && !master.getMandatoryAttachments().isBlank();
        boolean hasNewAttachments = request.getAttachmentPaths() != null && !request.getAttachmentPaths().isEmpty();
        boolean hasExistingAttachments = !attachmentrepo.findByTestObligationId(obligationId).isEmpty();
        if (attachmentsRequired && !hasNewAttachments && !hasExistingAttachments) {
            throw new IllegalArgumentException("Required attachments are missing: " + master.getMandatoryAttachments());
        }

        obligation.setTestDate(request.getTestDate());
        obligation.setFinalResult(request.getFinalResult());
        obligation.setContractorRemarks(request.getContractorRemarks());
        obligation.setSubmittedBy(request.getSubmittedBy());
        obligation.setSubmittedOn(LocalDateTime.now());
        obligation.setContractorStatus(ContractorStatus.SUBMITTED);
        obligation.setEngineerStatus(EngineerStatus.PENDING);

        TestObligation saved = testObligationrepo.save(obligation);

        // Link any files already uploaded via the attachment endpoint before this submit call.
        if (request.getAttachmentPaths() != null) {
            for (String path : request.getAttachmentPaths()) {
                String fileName = path.contains("/") ? path.substring(path.lastIndexOf('/') + 1) : path;
                attachFile(saved.getId(), fileName, path, null, request.getSubmittedBy());
            }
        }

        return saved;
    }

    @Override
    @Transactional
    public TestObligation reviewResult(Long obligationId, EngineerReviewRequest request) {
        TestObligation obligation = getById(obligationId);
        String decision = request.getDecision().toUpperCase();

        // Per spec: review comments mandatory for Return and Raise NCR, optional for Approve.
        if (!decision.equals("APPROVE") && (request.getReviewComments() == null || request.getReviewComments().isBlank())) {
            throw new IllegalArgumentException("Review comments are mandatory for this decision.");
        }

        obligation.setReviewDate(request.getReviewDate());
        obligation.setReviewedBy(request.getReviewedBy());
        obligation.setReviewComments(request.getReviewComments());

        switch (decision) {
            case "APPROVE" -> obligation.setEngineerStatus(EngineerStatus.APPROVED);
            case "RETURN_FOR_CORRECTION" -> {
                obligation.setEngineerStatus(EngineerStatus.RETURNED);
                obligation.setContractorStatus(ContractorStatus.PENDING); // back to contractor
            }
            case "RAISE_NCR" -> {
                obligation.setEngineerStatus(EngineerStatus.NCR_RAISED);

                NcrType ncrType = request.getNcrType() != null
                        ? NcrType.valueOf(request.getNcrType().toUpperCase()) : NcrType.NCR;
                if (ncrType == NcrType.NCR
                        && (request.getApplicableRequirement() == null || request.getApplicableRequirement().isBlank())) {
                    throw new IllegalArgumentException("Applicable Requirement is mandatory for an NCR.");
                }

                // Carries forward Project/Section/Contract/Test ID/material/batch automatically —
                // no re-entry, per "Integration with Quality Test Register".
                NcrObservation ncr = NcrObservation.builder()
                        .ncrCode("NCR-" + java.time.Year.now() + "-" + UUID.randomUUID().toString().substring(0, 5).toUpperCase())
                        .ncrType(ncrType)
                        .severity(request.getSeverity() != null
                                ? Severity.valueOf(request.getSeverity().toUpperCase()) : Severity.MODERATE)
                        .description(request.getNcrDescription() != null ? request.getNcrDescription() : request.getReviewComments())
                        .applicableRequirement(request.getApplicableRequirement())
                        .projectId(obligation.getProjectId())
                        .sectionId(obligation.getSectionId())
                        .contractId(obligation.getContractId())
                        .location(request.getLocation())
                        .sourceType("TEST_OBLIGATION")
                        .testObligationId(obligation.getId())
                        .raisedBy(request.getReviewedBy())
                        .raisedDate(request.getReviewDate())
                        .responsibleContractorId(request.getResponsibleContractorId())
                        .correctiveActionRequired(request.getCorrectiveActionRequired())
                        .targetClosureDate(request.getTargetClosureDate())
                        .status(NcrStatus.OPEN)
                        .build();
                NcrObservation savedNcr = ncrObservationrepo.save(ncr);
                obligation.setNcrObservationId(savedNcr.getId());
            }
            default -> throw new IllegalArgumentException("Unknown engineer decision: " + request.getDecision());
        }

        return testObligationrepo.save(obligation);
    }

    @Override
    @Transactional
    public TestObligation createRetest(Long originalObligationId, String createdBy) {
        TestObligation original = getById(originalObligationId);

        TestObligation retest = TestObligation.builder()
                .obligationCode("QT-" + java.time.Year.now() + "-" + UUID.randomUUID().toString().substring(0, 5).toUpperCase())
                .projectId(original.getProjectId())
                .sectionId(original.getSectionId())
                .contractId(original.getContractId())
                .materialCode(original.getMaterialCode())
                .materialName(original.getMaterialName())
                .qualityTestMasterId(original.getQualityTestMasterId())
                .testName(original.getTestName())
                .generatedFrom(TestObligationSource.MANUAL)
                .batchLotNo(original.getBatchLotNo())
                .obligationBasisCoverage("Retest of " + original.getObligationCode())
                .retestOfObligationId(original.getId())
                .contractorStatus(ContractorStatus.PENDING)
                .engineerStatus(EngineerStatus.PENDING)
                .build();

        return testObligationrepo.save(retest);
    }

    @Override
    @Transactional
    public TestObligationAttachment attachFile(Long obligationId, String fileName, String filePath, Long fileSizeKb, String uploadedBy) {
        // Validate the obligation exists before linking the attachment to it.
        getById(obligationId);
        TestObligationAttachment attachment = TestObligationAttachment.builder()
                .testObligationId(obligationId)
                .fileName(fileName)
                .filePath(filePath)
                .fileSizeKb(fileSizeKb)
                .uploadedBy(uploadedBy)
                .build();
        return attachmentrepo.save(attachment);
    }
}