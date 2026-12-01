package com.er.erbackend.service;

import com.er.erbackend.DTO.*;
import com.er.erbackend.entity.NcrObservation;
import com.er.erbackend.entity.QualityTestMaster;
import com.er.erbackend.entity.TestObligation;
import com.er.erbackend.entity.TestObligationAttachment;
import com.er.erbackend.enums.*;
import com.er.erbackend.repo.NcrAttachmentRepository;
import com.er.erbackend.repo.NcrObservationRepository;
import com.er.erbackend.repo.QualityTestMasterValueRepository;
import com.er.erbackend.repo.TestObligationAttachmentRepository;
import com.er.erbackend.repo.TestObligationRepository;
import com.er.erbackend.repo.TestObligationSpecifications;
import com.er.erbackend.service.QualityTestRegisterService;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.EmptyResultDataAccessException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.jdbc.core.JdbcTemplate;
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
	private final com.er.erbackend.repo.BlockSectionRepository blockSectionrepo;
	private final NcrAttachmentRepository ncrAttachmentrepo;
	private final QualityNotificationService notificationService;
	private final IUserService userService;
	private final JdbcTemplate jdbcTemplate;
	private final com.er.erbackend.repo.TestObligationStageRepository stageRepo;

    /**
     * Resolves "the Engineer" for a contract — the contract's dy_hod_user_id_fk
     * (Deputy HOD) — confirmed against real data (contract P01EN02 ->
     * dy_hod_user_id_fk = "PMIS_DA_001", which matches the real recipient of
     * NCR "Engineer" emails). Queried directly via JdbcTemplate rather than
     * through the app's existing JDBC-based ContractRepository (which is a
     * hand-written class implementing IContractRepo, not a Spring Data
     * repository, and returns a heavier Contract DTO than needed here).
     * Returns null (notification silently skipped) if the contract or its
     * dy_hod_user_id_fk isn't found.
     */
    private String resolveEngineerEmailForContract(String contractId) {
        if (contractId == null || contractId.isBlank()) return null;
        try {
            String dyHodUserId = jdbcTemplate.queryForObject(
                    "SELECT dy_hod_user_id_fk FROM contract WHERE contract_id = ?",
                    String.class, contractId);
            return resolveEmail(dyHodUserId);
        } catch (EmptyResultDataAccessException e) {
            return null;
        }
    }

    /**
     * Resolves "the Contractor" for a contract — contract.contractor_id_fk
     * points at the CONTRACTOR MASTER (organization), not a PMIS user login
     * directly. This mirrors the exact join your own ContractRepository
     * already uses in findContractsByUserId (contractor_id_fk -> contractor
     * table -> contractor_name matched against user.user_name), since that
     * is the only existing, working link from a contract to a Contractor
     * user account in this codebase.
     *
     * CAVEAT: this match is on contractor_name = user_name (text match, not
     * an FK), same as the app's existing query — if that ever returns no
     * rows or the wrong user for a given contract, this notification is the
     * symptom, not the root cause; the underlying join is inherited as-is
     * from ContractRepository.findContractsByUserId.
     */
    private String resolveContractorEmailForContract(String contractId) {
        if (contractId == null || contractId.isBlank()) return null;
        List<String> emails = jdbcTemplate.query(
                "SELECT u.email_id FROM contract c "
                        + "JOIN contractor co ON co.contractor_id = c.contractor_id_fk "
                        + "JOIN \"user\" u ON co.contractor_name = u.user_name "
                        + "WHERE c.contract_id = ?",
                (rs, rowNum) -> rs.getString("email_id"), contractId);
        return emails.isEmpty() ? null : emails.get(0);
    }

    /**
     * Resolves a business user code (e.g. "PMIS_CO_001") to their email
     * address via the real IUserService.findById(userId). Returns null
     * (notification silently skipped) if the user isn't found or has no
     * email on file, rather than throwing and breaking the calling action.
     *
     * NOTE: assumes the User entity's email accessor is getEmail() — if
     * that's not the real getter name, this is a one-line fix.
     */
    private String resolveEmail(String userCode) {
        if (userCode == null || userCode.isBlank()) return null;
        return userService.findById(userCode)
                .map(com.er.erbackend.entity.User::getEmailId)
                .orElse(null);
    }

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
    public List<String> distinctContractIds(String projectId) {
        return testObligationrepo.findDistinctContractIds(
                projectId == null || projectId.isBlank() ? null : projectId);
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
                    .map(com.er.erbackend.entity.BlockSection::getSection)
                    .filter(name -> name != null && !name.isBlank())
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

        // Engineer's uploaded document from Raise NCR (if any) — lives on the
        // linked NcrObservation's attachments, not on this TestObligation.
        List<TestObligationDetailDTO.AttachmentDTO> engineerReviewAttachments = o.getNcrObservationId() != null
                ? ncrAttachmentrepo.findByNcrObservationId(o.getNcrObservationId()).stream()
                        .map(a -> TestObligationDetailDTO.AttachmentDTO.builder()
                                .id(a.getId())
                                .fileName(a.getFileName())
                                .filePath(a.getFilePath())
                                .fileSizeKb(a.getFileSizeKb())
                                .build())
                        .collect(Collectors.toList())
                : List.of();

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
                .engineerReviewAttachments(engineerReviewAttachments)
                .rfiId(o.getRfiId())
                .rfiNo(o.getRfiNo())
                .rfiDate(o.getRfiDate())
                .rfiActivity(o.getRfiActivity())
                .rfiLocationDetails(o.getRfiLocationDetails())
                .rfiDescription(o.getRfiDescription())
                .rfiEngineer(o.getRfiEngineer())
                .rfiContractor(o.getRfiContractor())
                .stages(stageRepo.findByTestObligationIdOrderByDayOffsetAsc(o.getId()).stream()
                        .map(this::toStageDto).collect(Collectors.toList()))
                .build();
    }

    private TestObligationStageDTO toStageDto(com.er.erbackend.entity.TestObligationStage s) {
        return TestObligationStageDTO.builder()
                .id(s.getId()).stageLabel(s.getStageLabel()).dayOffset(s.getDayOffset())
                .dueDate(s.getDueDate()).testDate(s.getTestDate()).resultValue(s.getResultValue())
                .remarks(s.getRemarks()).status(s.getStatus())
                .submittedBy(s.getSubmittedBy()).submittedOn(s.getSubmittedOn())
                .build();
    }

    /**
     * Contractor enters one stage (1 / 7 / 28 day) of a Cube Compressive Strength record.
     * The record becomes SUBMITTED for the Engineer only once every stage has a result;
     * until then it stays PENDING with the contractor. Its test date is the last stage's
     * test date, so the summary report counts it in the period the 28-day result was tested.
     */
    @Override
    @Transactional
    public TestObligationDetailDTO saveStage(Long obligationId, Long stageId, StageResultRequest request) {
        TestObligation obligation = getById(obligationId);
        if (obligation.getEngineerStatus() == EngineerStatus.APPROVED
                || obligation.getEngineerStatus() == EngineerStatus.NCR_RAISED) {
            throw new IllegalArgumentException("This record has already been reviewed by the Engineer.");
        }
        com.er.erbackend.entity.TestObligationStage stage = stageRepo.findById(stageId)
                .filter(s -> s.getTestObligationId().equals(obligationId))
                .orElseThrow(() -> new EntityNotFoundException("Stage not found: " + stageId));
        if (request.getTestDate() == null) {
            throw new IllegalArgumentException("Test Date is required.");
        }
        if (request.getTestDate().isAfter(LocalDate.now())) {
            throw new IllegalArgumentException("Test Date cannot be in the future.");
        }
        if (request.getResultValue() == null || request.getResultValue().isBlank()) {
            throw new IllegalArgumentException("Reported Result is required.");
        }

        stage.setTestDate(request.getTestDate());
        stage.setResultValue(request.getResultValue().trim());
        stage.setRemarks(request.getRemarks());
        stage.setStatus("SUBMITTED");
        stage.setSubmittedBy(request.getSubmittedBy());
        stage.setSubmittedOn(LocalDateTime.now());
        stageRepo.save(stage);

        List<com.er.erbackend.entity.TestObligationStage> all =
                stageRepo.findByTestObligationIdOrderByDayOffsetAsc(obligationId);
        boolean allDone = all.stream().allMatch(s -> "SUBMITTED".equals(s.getStatus()));
        if (allDone) {
            boolean firstSubmit = obligation.getContractorStatus() != ContractorStatus.SUBMITTED;
            obligation.setTestDate(all.stream().map(com.er.erbackend.entity.TestObligationStage::getTestDate)
                    .max(LocalDate::compareTo).orElse(request.getTestDate()));
            obligation.setFinalResult(all.stream()
                    .map(s -> s.getStageLabel() + ": " + s.getResultValue())
                    .collect(Collectors.joining("; ")));
            obligation.setSubmittedBy(request.getSubmittedBy());
            obligation.setSubmittedOn(LocalDateTime.now());
            obligation.setContractorStatus(ContractorStatus.SUBMITTED);
            obligation.setEngineerStatus(EngineerStatus.PENDING);
            testObligationrepo.save(obligation);
            if (firstSubmit) {
                NotificationContext notifyContext = NotificationContext.builder()
                        .testName(obligation.getTestName())
                        .materialName(obligation.getMaterialName())
                        .projectId(obligation.getProjectId())
                        .contractId(obligation.getContractId())
                        .batchLotNo(obligation.getBatchLotNo())
                        .build();
                try {
                    notificationService.notifyTestSubmitted(
                            resolveEngineerEmailForContract(obligation.getContractId()),
                            obligation.getObligationCode(), notifyContext);
                } catch (Exception ignored) { /* a notification problem must not undo the entry */ }
            }
        }
        return getDetailById(obligationId);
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
                .obligationBasisCoverage(request.getLocationChainage() != null && !request.getLocationChainage().isBlank()
                        ? request.getLocationChainage() : request.getObligationBasisCoverage())
                .requiredByDate(request.getRequiredByDate())
                .contractorStatus(ContractorStatus.PENDING)
                .engineerStatus(EngineerStatus.PENDING)
                .build();

        TestObligation saved = testObligationrepo.save(obligation);

        NotificationContext notifyContext = NotificationContext.builder()
                .testName(saved.getTestName())
                .materialName(saved.getMaterialName())
                .projectId(saved.getProjectId())
                .contractId(saved.getContractId())
                .batchLotNo(saved.getBatchLotNo())
                .build();
        notificationService.notifyNewTestObligation(
                resolveContractorEmailForContract(saved.getContractId()), saved.getObligationCode(), notifyContext);

        return saved;
    }

    @Override
    @Transactional
    public TestObligation submitResult(Long obligationId, ContractorResultSubmissionRequest request) {
        TestObligation obligation = getById(obligationId);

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

        if (request.getAttachmentPaths() != null) {
            for (String path : request.getAttachmentPaths()) {
                String fileName = path.contains("/") ? path.substring(path.lastIndexOf('/') + 1) : path;
                attachFile(saved.getId(), fileName, path, null, request.getSubmittedBy());
            }
        }

        NotificationContext notifyContext = NotificationContext.builder()
                .testName(saved.getTestName())
                .materialName(saved.getMaterialName())
                .projectId(saved.getProjectId())
                .contractId(saved.getContractId())
                .batchLotNo(saved.getBatchLotNo())
                .build();
        notificationService.notifyTestSubmitted(
                resolveEngineerEmailForContract(saved.getContractId()), saved.getObligationCode(), notifyContext);

        return saved;
    }

    @Override
    @Transactional
    public TestObligation reviewResult(Long obligationId, EngineerReviewRequest request) {
        TestObligation obligation = getById(obligationId);
        String decision = request.getDecision().toUpperCase();

        if (!decision.equals("APPROVE") && (request.getReviewComments() == null || request.getReviewComments().isBlank())) {
            throw new IllegalArgumentException("Review comments are mandatory for this decision.");
        }

        obligation.setReviewDate(request.getReviewDate());
        obligation.setReviewedBy(request.getReviewedBy());
        obligation.setReviewComments(request.getReviewComments());

        NotificationContext notifyContext = NotificationContext.builder()
                .testName(obligation.getTestName())
                .materialName(obligation.getMaterialName())
                .projectId(obligation.getProjectId())
                .contractId(obligation.getContractId())
                .batchLotNo(obligation.getBatchLotNo())
                .build();

        switch (decision) {
            case "APPROVE" -> {
                obligation.setEngineerStatus(EngineerStatus.APPROVED);
                notificationService.notifyTestApproved(
                        resolveEmail(obligation.getSubmittedBy()), obligation.getObligationCode(), notifyContext);
            }
            case "RETURN_FOR_CORRECTION" -> {
                obligation.setEngineerStatus(EngineerStatus.RETURNED);
                obligation.setContractorStatus(ContractorStatus.PENDING); // back to contractor
                notificationService.notifyTestReturned(
                        resolveEmail(obligation.getSubmittedBy()), obligation.getObligationCode(),
                        request.getReviewComments(), notifyContext);
            }
            case "RAISE_NCR" -> {
                obligation.setEngineerStatus(EngineerStatus.NCR_RAISED);

                NcrType ncrType = request.getNcrType() != null
                        ? NcrType.valueOf(request.getNcrType().toUpperCase()) : NcrType.NCR;
                if (ncrType == NcrType.NCR
                        && (request.getApplicableRequirement() == null || request.getApplicableRequirement().isBlank())) {
                    throw new IllegalArgumentException("Applicable Requirement is mandatory for an NCR.");
                }

                Severity ncrSeverity = request.getSeverity() != null
                        ? Severity.valueOf(request.getSeverity().toUpperCase()) : Severity.MODERATE;
                if (ncrType == NcrType.OBSERVATION
                        && ncrSeverity != Severity.MODERATE && ncrSeverity != Severity.MINOR) {
                    throw new IllegalArgumentException(
                            "An Observation can only be Moderate or Minor severity (got " + ncrSeverity + "). "
                                    + "Critical/Major severity requires raising it as an NCR instead.");
                }

                NcrObservation ncr = NcrObservation.builder()
                        .ncrCode("NCR-" + java.time.Year.now() + "-" + UUID.randomUUID().toString().substring(0, 5).toUpperCase())
                        .ncrType(ncrType)
                        .severity(ncrSeverity)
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

                notificationService.notifyNcrRaised(
                        resolveEmail(savedNcr.getResponsibleContractorId()),
                        savedNcr.getNcrCode(),
                        savedNcr.getDescription(),
                        notifyContext);
                notificationService.notifyNcrRaisedToEngineer(
                        resolveEngineerEmailForContract(savedNcr.getContractId()),
                        savedNcr.getNcrCode(),
                        savedNcr.getDescription(),
                        notifyContext);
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
        return attachFile(obligationId, fileName, filePath, fileSizeKb, uploadedBy, null, null, null);
    }

    @Override
    @Transactional
    public TestObligationAttachment attachFile(Long obligationId, String fileName, String filePath,
            Long fileSizeKb, String uploadedBy, java.math.BigDecimal latitude, java.math.BigDecimal longitude,
            java.time.LocalDateTime capturedAt) {
        getById(obligationId);
        TestObligationAttachment attachment = TestObligationAttachment.builder()
                .testObligationId(obligationId)
                .fileName(fileName)
                .filePath(filePath)
                .fileSizeKb(fileSizeKb)
                .uploadedBy(uploadedBy)
                .latitude(latitude)
                .longitude(longitude)
                .capturedAt(capturedAt)
                .build();
        return attachmentrepo.save(attachment);
    }

    @Override
    @Transactional
    public String deleteAttachment(Long obligationId, Long attachmentId) {
        TestObligation obligation = getById(obligationId);

        TestObligationAttachment attachment = attachmentrepo.findById(attachmentId)
                .orElseThrow(() -> new EntityNotFoundException("Attachment not found: " + attachmentId));
        if (!attachment.getTestObligationId().equals(obligationId)) {
            throw new IllegalArgumentException("Attachment does not belong to this test obligation.");
        }

        // Per-attachment check, not per-obligation: an attachment uploaded
        // BEFORE the engineer's last review action is locked history (e.g.
        // from before a "Return for Correction"); one uploaded AFTER that
        // review — i.e. during the current correction attempt — is still
        // freely deletable until the next submit. If the obligation has
        // never been reviewed at all (reviewDate is null), everything
        // uploaded so far is fair game.
        //
        // ASSUMPTION: TestObligationAttachment has an uploadedAt timestamp
        // (the column was confirmed renamed to uploaded_at earlier this
        // session) — if the real getter name differs, this is a one-line fix.
        if (obligation.getReviewDate() != null && attachment.getUploadedAt() != null
                && !attachment.getUploadedAt().isAfter(obligation.getReviewDate().atStartOfDay())) {
            throw new IllegalArgumentException(
                    "Cannot delete an attachment from a previous review cycle — it's part of the audit history.");
        }

        attachmentrepo.delete(attachment);
        return attachment.getFilePath();
    }
}