package com.swr.swrbackend.rfi.serviceImpl;

import java.io.File;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import com.swr.swrbackend.rfi.constants.ESignStatus;
import com.swr.swrbackend.rfi.constants.EnumRfiStatus;
import com.swr.swrbackend.rfi.constants.EnumValidation;
import com.swr.swrbackend.rfi.constants.InspectionWorkFlowStatus;
import com.swr.swrbackend.rfi.dto.AttachmentFileDTO;
import com.swr.swrbackend.rfi.dto.ChecklistItemDTO;
import com.swr.swrbackend.rfi.dto.ChecklistTableDataDTO;
import com.swr.swrbackend.rfi.dto.ChecklistsDTO;
import com.swr.swrbackend.rfi.dto.ContractFilterDto;
import com.swr.swrbackend.rfi.dto.DescriptionEnclosureDTO;
import com.swr.swrbackend.rfi.dto.EnclosureDTO;
import com.swr.swrbackend.rfi.dto.GetRfiDTO;
import com.swr.swrbackend.rfi.dto.MaterialInspectionDetailsDTO;
import com.swr.swrbackend.rfi.dto.MeasurementDTO;
import com.swr.swrbackend.rfi.dto.ProjectFilterDto;
import com.swr.swrbackend.rfi.dto.RfiAttachmentDTO;
import com.swr.swrbackend.rfi.dto.RfiCategoryFilterDto;
import com.swr.swrbackend.rfi.dto.RfiCategoryPermissionDto;
import com.swr.swrbackend.rfi.dto.RfiChecklistItemDTO;
import com.swr.swrbackend.rfi.dto.RfiChecklistItemProjection;
import com.swr.swrbackend.rfi.dto.RfiDTO;
import com.swr.swrbackend.rfi.dto.RfiDetailsDTO;
import com.swr.swrbackend.rfi.dto.RfiEnclosureChecklistDTO;
import com.swr.swrbackend.rfi.dto.RfiInspectionDetailDTO;
import com.swr.swrbackend.rfi.dto.RfiReportDTO;
import com.swr.swrbackend.rfi.dto.RfiStatusProjection;
import com.swr.swrbackend.rfi.dto.RfiValidateDTO;
import com.swr.swrbackend.rfi.dto.RfiValidationHistoryDTO;
import com.swr.swrbackend.rfi.dto.RfiValidatorDTO;
import com.swr.swrbackend.rfi.dto.ValidationAccessResponseDto;
import com.swr.swrbackend.rfi.dto.ValidationFilterRequestDto;
import com.swr.swrbackend.rfi.dto.WorkInspectionDetailsDTO;
import com.swr.swrbackend.rfi.entity.RFI;
import com.swr.swrbackend.rfi.entity.RFIInspectionDetails;
import com.swr.swrbackend.rfi.entity.RfiValidation;
import com.swr.swrbackend.rfi.repository.ChecklistDescriptionRepository;
import com.swr.swrbackend.rfi.repository.MeasurementsRepository;
import com.swr.swrbackend.rfi.repository.RFIEnclosureRepository;
import com.swr.swrbackend.rfi.repository.RFIInspectionChecklistRepository;
import com.swr.swrbackend.rfi.repository.RFIInspectionDetailsRepository;
import com.swr.swrbackend.rfi.repository.RFIRepository;
import com.swr.swrbackend.rfi.repository.RfiAttachmentRepository;
import com.swr.swrbackend.rfi.repository.RfiContractRepository;
import com.swr.swrbackend.rfi.repository.RfiDescriptionRepository;
import com.swr.swrbackend.rfi.repository.RfiValidationRepository;
import com.swr.swrbackend.rfi.service.RfiValidationService;
import com.swr.swrbackend.rfi.service.ValidationPdfGenerationService;

import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;



@Service
@RequiredArgsConstructor
public class RfiValidationServiceImpl implements RfiValidationService {

	private final RFIRepository rfiRepository;
	private final RfiValidationRepository rfiValidationRepository;
	private final ChecklistDescriptionRepository checklistDescriptionRepository;
	private final RFIEnclosureRepository enclosureRepository;
	private final MeasurementsRepository measurementsRepository;
	private final RFIInspectionDetailsRepository inspRepo;
	private final RfiContractRepository contractRepository;
	private final ValidationPdfGenerationService validationPdfGenerationService;
	private final RfiDescriptionRepository rfiDescriptionRepository;

	private final RfiAttachmentRepository rfiAttachmentRepository;
	
	private final RFIInspectionChecklistRepository rfiChecklistItemRepository;
	
    @Value("${rfi.pdf.storage-path}")
    private String pdfStoragePath;


	@Autowired
	private RFIEmailService emailService;
	
	
	
	
	
	@Override
	public ValidationAccessResponseDto getValidationAccess(
	        String userRole,
	        String userType,
	        String userId) {

	    boolean isItAdmin =
	            "IT Admin".equalsIgnoreCase(userRole);

	    boolean isDataAdmin =
	            "Data Admin".equalsIgnoreCase(userRole);

	    boolean isHod =
	            "HOD".equalsIgnoreCase(userType);

	    boolean validator = isItAdmin || isDataAdmin || isHod;

	    if (!validator && userId != null && !userId.trim().isEmpty()) {

	        RfiCategoryPermissionDto permissions =
	                rfiValidationRepository
	                        .findRFIValidationAccessPermissions(userId);

	        validator = permissions != null
	                && permissions.isCanValidate();
	    }

	    return new ValidationAccessResponseDto(validator);
	}
	


	
	@Override
	public List<GetRfiDTO> showValidations(
	        String userRole,
	        String userType,
	        String userId,
	        String department,
	        String userName,
	        String designation,
	        ValidationFilterRequestDto request) {

	    if (request == null) {
	        request = new ValidationFilterRequestDto();
	    }

	    String projectId = request.getProjectId();
	    String contractId = request.getContractId();
	    String rfiCategory = request.getRfiCategory();

	    projectId = projectId != null && !projectId.trim().isEmpty()
	            ? projectId.trim() : null;

	    contractId = contractId != null && !contractId.trim().isEmpty()
	            ? contractId.trim() : null;

	    rfiCategory = rfiCategory != null && !rfiCategory.trim().isEmpty()
	            ? rfiCategory.trim() : null;

	    boolean isItAdmin = "IT Admin".equalsIgnoreCase(userRole);
	    boolean isDataAdmin = "Data Admin".equalsIgnoreCase(userRole);
	    boolean isHod = "HOD".equalsIgnoreCase(userType);

	    // 1. IT Admin
	    if (isItAdmin) {
	        return rfiValidationRepository.getRfiValidationsItAdmin(
	                projectId, contractId, rfiCategory);
	    }

	    // 2. User permissions: Validator / Engineer
	    RfiCategoryPermissionDto permissions =
	            rfiValidationRepository
	                    .findRFIValidationAccessPermissions(userId);

	    if (permissions != null
	            && (permissions.isCanValidate() || permissions.isCanVerify())) {

	        List<GetRfiDTO> result = new ArrayList<>();

	        if (permissions.isCanValidate()) {
	            result.addAll(
	                    rfiValidationRepository.getRfiValidationsSentToUser(
	                            userId, projectId, contractId, rfiCategory));
	        }

	        if (permissions.isCanVerify()) {
	            result.addAll(
	                    rfiValidationRepository.getRfiValidationsAssignedToEngineer(
	                            userId, projectId, contractId, rfiCategory));
	        }

	        Map<Long, GetRfiDTO> unique = new LinkedHashMap<>();

	        for (GetRfiDTO dto : result) {
	            unique.putIfAbsent(dto.getLongRfiValidateId(), dto);
	        }

	        return new ArrayList<>(unique.values());
	    }

	    // 3. HOD
	    if (isHod) {
	        List<String> contracts =
	                rfiValidationRepository.findAssignedContractIds(userId);

	        if (contracts == null || contracts.isEmpty()) {
	            return Collections.emptyList();
	        }

	        return rfiValidationRepository.getRfiValidationsByContracts(
	                contracts, projectId, contractId, rfiCategory);
	    }

	    // 4. Data Admin
	    if (isDataAdmin) {
	        List<String> contracts =
	                rfiValidationRepository.findAssignedContractIds(userId);

	        if (contracts == null || contracts.isEmpty()) {
	            return Collections.emptyList();
	        }

	        return rfiValidationRepository.getRfiValidationsByContracts(
	                contracts, projectId, contractId, rfiCategory);
	    }

	    return Collections.emptyList();
	}

    
    

	
	// ============================================================
	// COMMON HELPER: NORMALIZE OPTIONAL FILTERS
	// ============================================================

	private String normalizeFilter(String value) {
	    return value != null && !value.trim().isEmpty()
	            ? value.trim()
	            : null;
	}
	
	
	
	


	@Override
	public List<ProjectFilterDto> getValidationProjectFilter(
	        String userRole,
	        String userType,
	        String userId,
	        String department,
	        ValidationFilterRequestDto request) {

	    if (request == null) {
	        request = new ValidationFilterRequestDto();
	    }

	    String contractId = normalizeFilter(request.getContractId());
	    String rfiCategory = normalizeFilter(request.getRfiCategory());

	    boolean isItAdmin = "IT Admin".equalsIgnoreCase(userRole);
	    boolean isDataAdmin = "Data Admin".equalsIgnoreCase(userRole);
	    boolean isHod = "HOD".equalsIgnoreCase(userType);

	    // 1. IT Admin
	    if (isItAdmin) {
	        return rfiValidationRepository.getValidationProjectsItAdmin(
	                contractId, rfiCategory);
	    }

	    // 2. User permissions: Validator / Engineer
	    RfiCategoryPermissionDto permissions =
	            rfiValidationRepository
	                    .findRFIValidationAccessPermissions(userId);

	    if (permissions != null
	            && (permissions.isCanValidate() || permissions.isCanVerify())) {

	        List<ProjectFilterDto> result = new ArrayList<>();

	        if (permissions.isCanValidate()) {
	            result.addAll(
	                    rfiValidationRepository.getValidationProjectsSentToUser(
	                            userId, contractId, rfiCategory));
	        }

	        if (permissions.isCanVerify()) {
	            result.addAll(
	                    rfiValidationRepository
	                            .getValidationProjectsAssignedToEngineer(
	                                    userId, contractId, rfiCategory));
	        }

	        Map<String, ProjectFilterDto> unique = new LinkedHashMap<>();

	        for (ProjectFilterDto dto : result) {
	            unique.putIfAbsent(dto.getProjectId(), dto);
	        }

	        return new ArrayList<>(unique.values());
	    }

	    // 3. HOD
	    if (isHod) {
	        List<String> contracts =
	                rfiValidationRepository.findAssignedContractIds(userId);

	        if (contracts == null || contracts.isEmpty()) {
	            return Collections.emptyList();
	        }

	        return rfiValidationRepository
	                .getValidationProjectsByAssignedContracts(
	                        contracts, contractId, rfiCategory);
	    }

	    // 4. Data Admin
	    if (isDataAdmin) {
	        List<String> contracts =
	                rfiValidationRepository.findAssignedContractIds(userId);

	        if (contracts == null || contracts.isEmpty()) {
	            return Collections.emptyList();
	        }

	        return rfiValidationRepository
	                .getValidationProjectsByAssignedContracts(
	                        contracts, contractId, rfiCategory);
	    }

	    return Collections.emptyList();
	}
	
	
	
	


	// ============================================================
	// CONTRACT FILTER SERVICE
	// ============================================================

@Override
public List<ContractFilterDto> getValidationContractFilter(
        String userRole,
        String userType,
        String userId,
        String department,
        ValidationFilterRequestDto request) {

    if (request == null) {
        request = new ValidationFilterRequestDto();
    }

    String projectId = normalizeFilter(request.getProjectId());
    String rfiCategory = normalizeFilter(request.getRfiCategory());

    boolean isItAdmin = "IT Admin".equalsIgnoreCase(userRole);
    boolean isDataAdmin = "Data Admin".equalsIgnoreCase(userRole);
    boolean isHod = "HOD".equalsIgnoreCase(userType);

    // 1. IT Admin
    if (isItAdmin) {
        return rfiValidationRepository.getValidationContractsItAdmin(
                projectId, rfiCategory);
    }

    // 2. User permissions: Validator / Engineer
    RfiCategoryPermissionDto permissions =
            rfiValidationRepository
                    .findRFIValidationAccessPermissions(userId);

    if (permissions != null
            && (permissions.isCanValidate() || permissions.isCanVerify())) {

        List<ContractFilterDto> result = new ArrayList<>();

        if (permissions.isCanValidate()) {
            result.addAll(
                    rfiValidationRepository.getValidationContractsSentToUser(
                            userId, projectId, rfiCategory));
        }

        if (permissions.isCanVerify()) {
            result.addAll(
                    rfiValidationRepository
                            .getValidationContractsAssignedToEngineer(
                                    userId, projectId, rfiCategory));
        }

        Map<String, ContractFilterDto> unique = new LinkedHashMap<>();

        for (ContractFilterDto dto : result) {
            unique.putIfAbsent(dto.getContractId(), dto);
        }

        return new ArrayList<>(unique.values());
    }

    // 3. HOD
    if (isHod) {
        List<String> contracts =
                rfiValidationRepository.findAssignedContractIds(userId);

        if (contracts == null || contracts.isEmpty()) {
            return Collections.emptyList();
        }

        return rfiValidationRepository
                .getValidationContractsByAssignedContracts(
                        contracts, projectId, rfiCategory);
    }

    // 4. Data Admin
    if (isDataAdmin) {
        List<String> contracts =
                rfiValidationRepository.findAssignedContractIds(userId);

        if (contracts == null || contracts.isEmpty()) {
            return Collections.emptyList();
        }

        return rfiValidationRepository
                .getValidationContractsByAssignedContracts(
                        contracts, projectId, rfiCategory);
    }

    return Collections.emptyList();
}	
	
	
	


	// ============================================================
	// RFI CATEGORY FILTER SERVICE
	// ============================================================

@Override
public List<RfiCategoryFilterDto> getValidationRfiCategoryFilter(
        String userRole,
        String userType,
        String userId,
        String department,
        ValidationFilterRequestDto request) {

    if (request == null) {
        request = new ValidationFilterRequestDto();
    }

    String projectId = normalizeFilter(request.getProjectId());
    String contractId = normalizeFilter(request.getContractId());

    boolean isItAdmin = "IT Admin".equalsIgnoreCase(userRole);
    boolean isDataAdmin = "Data Admin".equalsIgnoreCase(userRole);
    boolean isHod = "HOD".equalsIgnoreCase(userType);

    // 1. IT Admin
    if (isItAdmin) {
        return rfiValidationRepository
                .getValidationRfiCategoriesItAdmin(
                        projectId, contractId);
    }

    // 2. User permissions: Validator / Engineer
    RfiCategoryPermissionDto permissions =
            rfiValidationRepository
                    .findRFIValidationAccessPermissions(userId);

    if (permissions != null
            && (permissions.isCanValidate() || permissions.isCanVerify())) {

        List<RfiCategoryFilterDto> result = new ArrayList<>();

        if (permissions.isCanValidate()) {
            result.addAll(
                    rfiValidationRepository.getValidationCategoriesSentToUser(
                            userId, projectId, contractId));
        }

        if (permissions.isCanVerify()) {
            result.addAll(
                    rfiValidationRepository
                            .getValidationCategoriesAssignedToEngineer(
                                    userId, projectId, contractId));
        }

        Map<String, RfiCategoryFilterDto> unique = new LinkedHashMap<>();

        for (RfiCategoryFilterDto dto : result) {
            unique.putIfAbsent(dto.getRfiCategory(), dto);
        }

        return new ArrayList<>(unique.values());
    }

    // 3. HOD
    if (isHod) {
        List<String> contracts =
                rfiValidationRepository.findAssignedContractIds(userId);

        if (contracts == null || contracts.isEmpty()) {
            return Collections.emptyList();
        }

        return rfiValidationRepository
                .getValidationRfiCategoriesByAssignedContracts(
                        contracts, projectId, contractId);
    }

    // 4. Data Admin
    if (isDataAdmin) {
        List<String> contracts =
                rfiValidationRepository.findAssignedContractIds(userId);

        if (contracts == null || contracts.isEmpty()) {
            return Collections.emptyList();
        }

        return rfiValidationRepository
                .getValidationRfiCategoriesByAssignedContracts(
                        contracts, projectId, contractId);
    }

    return Collections.emptyList();
}	
	
	

	
	
	
	
	
	@Override
	public List<RfiValidatorDTO> getValidatorsList(
	        String contractId,
	        String rfiCategory,
	        Long rfiId) {

	    if (contractId == null || contractId.trim().isEmpty()) {
	        throw new IllegalArgumentException("Contract ID is required");
	    }

	    if (rfiCategory == null || rfiCategory.trim().isEmpty()) {
	        throw new IllegalArgumentException("RFI category is required");
	    }

	    if (rfiId == null) {
	        throw new IllegalArgumentException("RFI ID is required");
	    }

	    String permissionType;

	    switch (rfiCategory.trim().toUpperCase()) {
	        case "WORK":
	            permissionType = "work";
	            break;

	        case "QUALITY_OR_SAFETY":
	            permissionType = "quality_or_safety";
	            break;

	        case "MATERIAL":
	            permissionType = "material";
	            break;

	        default:
	            throw new IllegalArgumentException(
	                    "Invalid RFI category: " + rfiCategory
	            );
	    }

	    List<Object[]> rows =
	            rfiValidationRepository.getValidatorsList(
	                    contractId.trim(),
	                    permissionType,
	                    rfiId
	            );

	    return rows.stream()
	            .map(row -> new RfiValidatorDTO(
	                    row[0] != null ? row[0].toString() : null,
	                    row[1] != null ? row[1].toString() : null,
	                    row[2] != null ? row[2].toString() : null
	            ))
	            .collect(Collectors.toList());
	}
	
	
	
	
	
	
	
	
	
	
	
	
	
	
	@Override
	@Transactional
	public String sendRfiForValidation(
	        Long rfiId,
	        String sentToUserId,
	        String sentToUserName,
	        String validationType) {

	    if (sentToUserId == null || sentToUserId.trim().isEmpty()) {
	        return "Please select a validator.";
	    }

	    if (validationType == null || validationType.trim().isEmpty()) {
	        return "Please select a validation type.";
	    }

	    Optional<RfiStatusProjection> rfiProjOpt =
	            rfiRepository.findStatusById(rfiId);

	    if (rfiProjOpt.isEmpty()) {
	        return "RFI not found.";
	    }

	    RfiStatusProjection rfi = rfiProjOpt.get();

	    if (EnumRfiStatus.VALIDATION_PENDING.name()
	            .equalsIgnoreCase(rfi.getStatus())) {
	        return "RFI has already been sent for validation.";
	    }

	    if (EnumRfiStatus.INSPECTION_DONE.name()
	            .equalsIgnoreCase(rfi.getStatus())) {
	        return "RFI has already been Closed.";
	    }

	    if (!EnumRfiStatus.INSPECTED_BY_AE.name()
	            .equalsIgnoreCase(rfi.getStatus())) {
	        return "RFI has not been inspected yet by the engineer.";
	    }

	    if (rfi.getApprovalStatus() == null) {
	        return "Inspection Approval Status By Engineer is Pending...";
	    }

	    if (!"Accepted".equalsIgnoreCase(rfi.getApprovalStatus())) {
	        return "Inspection was rejected by the engineer.";
	    }

	    RFI fullRfi = rfiRepository.findById(rfiId)
	            .orElseThrow(() -> new RuntimeException("RFI not found"));

	    RfiValidation validation = new RfiValidation();

	    validation.setRfi(fullRfi);
	    validation.setSentToUserId(sentToUserId.trim());

	    validation.setSentToUserName(
	            sentToUserName != null && !sentToUserName.trim().isEmpty()
	                    ? sentToUserName.trim()
	                    : null
	    );

	    validation.setValidationType(validationType.trim().toUpperCase());
	    validation.setSentForValidationAt(LocalDateTime.now());
	    validation.setIsValidationCompleted(false);
	    validation.setEnumValidation(null);

	    if (fullRfi.getRfiValidations() == null) {
	        fullRfi.setRfiValidations(new ArrayList<>());
	    }

	    fullRfi.getRfiValidations().add(validation);
	    fullRfi.setStatus(EnumRfiStatus.VALIDATION_PENDING);

	    rfiRepository.save(fullRfi);

	    return "RFI sent for validation successfully.";
	}
	
	
	
	
	
	
	
	
	
	
	
	



	public RfiInspectionDetailDTO getRfiInspectionDetails(Long id) {

	    List<RfiDTO> rfiResults =
	            rfiRepository.findRfiDetailsNative(id);

	    if (rfiResults == null || rfiResults.isEmpty()) {
	        return null;
	    }

	    RfiDTO rfi = rfiResults.get(0);

	    // Enclosures
	    List<DescriptionEnclosureDTO> enclosures =
	            rfiDescriptionRepository.findDescriptionEnclosures(id);

	    // Measurements
	    List<MeasurementDTO> measurements =
	            measurementsRepository.findMeasurement(id);

	    // Attachments
	    List<RfiAttachmentDTO> attachments =
	            rfiAttachmentRepository.findAttachments(id);

	    // Material / work details
	    List<MaterialInspectionDetailsDTO> materialDetails = null;
	    List<WorkInspectionDetailsDTO> workDetails = null;

	    if (rfi.getRfiCategory() != null) {

	        if ("MATERIAL".equalsIgnoreCase(rfi.getRfiCategory())) {

	            materialDetails =
	                    rfiRepository.findMaterialInspectionDetails(id);

	        } else if ("WORK".equalsIgnoreCase(rfi.getRfiCategory())) {

	            workDetails =
	                    rfiRepository.findWorkInspectionDetails(id);
	        }
	    }

	    // Load checklist rows, including checklist_description.checklist_description.
	    List<RfiChecklistItemProjection> checklistRows =
	            rfiChecklistItemRepository.findChecklistRowsForPdf(id);

	    Map<String, RfiEnclosureChecklistDTO> grouped =
	            new LinkedHashMap<>();

	    if (checklistRows != null) {

	        for (RfiChecklistItemProjection row : checklistRows) {

	            if (row == null) {
	                continue;
	            }

	            String descriptionId =
	                    row.getRfiDescriptionIdFk() == null
	                            ? ""
	                            : row.getRfiDescriptionIdFk().trim();

	            String enclosureId =
	                    row.getEnclosureIdFk() == null
	                            ? ""
	                            : row.getEnclosureIdFk().trim();

	            // Each description/enclosure combination gets its own table.
	            String key = descriptionId + "|" + enclosureId;

	            RfiEnclosureChecklistDTO group =
	                    grouped.computeIfAbsent(
	                            key,
	                            ignored -> new RfiEnclosureChecklistDTO(
	                                    descriptionId,
	                                    enclosureId,
	                                    row.getRfiDescription(),
	                                    row.getEnclosure(),
	                                    new ArrayList<>()
	                            )
	                    );

	            String description = row.getDescription() == null
	                    ? ""
	                    : row.getDescription().trim();

	            // Preserve rows containing a description even if status/remarks are blank.
	            group.getChecklist().add(
	                    new RfiChecklistItemDTO(
	                            row.getId(),
	                            description,
	                            row.getContractorStatus(),
	                            row.getEngineerStatus(),
	                            row.getContractorRemark(),
	                            row.getAeRemark()
	                    )
	            );
	        }
	    }

	    return new RfiInspectionDetailDTO(
	            rfi,
	            enclosures,
	            measurements,
	            attachments,
	            materialDetails,
	            workDetails,
	            new ArrayList<>(grouped.values())
	    );
	}
	
	
	
	@Override
	@Transactional
	public boolean validateRfi(RfiValidateDTO dto) {

	    if (dto == null
	            || dto.getLong_rfi_id() == null
	            || dto.getLong_rfi_validate_id() == null) {

	        throw new IllegalArgumentException(
	                "RFI ID and validation ID are required."
	        );
	    }

	    if (dto.getAction() == null) {
	        throw new IllegalArgumentException(
	                "Validation action cannot be null."
	        );
	    }

	    // Load RFI.
	    RFI rfi = rfiRepository
	            .findById(dto.getLong_rfi_id())
	            .orElseThrow(
	                    () -> new IllegalArgumentException("Invalid RFI ID.")
	            );

	    // Load the existing validation record.
	    RfiValidation validation = rfiValidationRepository
	            .findById(dto.getLong_rfi_validate_id())
	            .orElseThrow(
	                    () -> new IllegalArgumentException("Invalid validation ID.")
	            );

	    if (validation.getRfi() != null
	            && !validation.getRfi().getId().equals(rfi.getId())) {

	        throw new IllegalArgumentException(
	                "The validation record does not belong to this RFI."
	        );
	    }

	    EnumValidation status = dto.getAction();

	    boolean returnedForClarification =
	            status == EnumValidation.Returned_For_Clarification;

	    // Find the engineer's inspection record.
	    RFIInspectionDetails inspection = inspRepo
	            .findByRfiIdAndUploadedBy(
	                    dto.getLong_rfi_id(),
	                    "Engg"
	            )
	            .orElse(null);

	    // Update RFI and inspection status.
	    if (returnedForClarification) {

	        rfi.setStatus(
	                EnumRfiStatus.UNDER_ENGG_RECTIFICATION
	        );

	        rfi.setEStatus(
	                ESignStatus.CON_SUCCESS
	        );

	        if (inspection != null) {

	            inspection.setWorkStatus(
	                    InspectionWorkFlowStatus.draft
	            );

	            inspection.setRectifyMessage(
	                    dto.getComment()
	            );

	            inspRepo.save(inspection);
	        }

	    } else {

	        rfi.setStatus(
	                EnumRfiStatus.INSPECTED_BY_AE
	        );
	    }

	    // Update the existing validation record.
	    validation.setRemarks(dto.getRemarks());
	    validation.setEnumValidation(status);
	    validation.setComment(dto.getComment());

	    validation.setValidatedByUserId(
	            dto.getValidatedByUserId()
	    );

	    validation.setValidatedByUserName(
	            dto.getValidatedByUserName()
	    );

	    validation.setValidatedOn(
	            LocalDateTime.now()
	    );

	    validation.setIsValidationCompleted(
	            !returnedForClarification
	    );

	    rfiRepository.save(rfi);
	    rfiValidationRepository.saveAndFlush(validation);

	    // Keep your existing email/push-notification block here.

	    // Do not rebuild the PDF when returning for clarification.
	    if (returnedForClarification) {
	        return true;
	    }

	    // Locate the existing inspection PDF.
	    String signedPdfName = rfi.getESignedFilePath();

	    if (signedPdfName == null || signedPdfName.isBlank()) {
	        throw new IllegalStateException(
	                "E-signed inspection PDF path is empty."
	        );
	    }

	    File signedPdf = new File(
	            pdfStoragePath,
	            signedPdfName
	    );

	    if (!signedPdf.isFile()) {
	        throw new IllegalStateException(
	                "Inspection PDF was not found: "
	                        + signedPdf.getAbsolutePath()
	        );
	    }

	    // Load inspection details and grouped checklist rows.
	    RfiInspectionDetailDTO inspectionDetails =
	            getRfiInspectionDetails(rfi.getId());

	    if (inspectionDetails == null) {
	        throw new IllegalStateException(
	                "RFI inspection details could not be loaded."
	        );
	    }

	    // Load completed validation history in chronological order.
	    List<RfiValidation> completedHistory =
	            rfiValidationRepository
	                    .findByRfi_IdAndIsValidationCompletedTrueOrderByValidatedOnAsc(
	                            rfi.getId()
	                    );

	    // Rebuild the PDF with the current validation as the final row.
	    validationPdfGenerationService.rebuildPdf(
	            signedPdf,
	            inspectionDetails,
	            completedHistory,
	            validation
	    );

	    return true;
	}
	
	
	
	
	
	
	
	
	
	
	private List<AttachmentFileDTO> parseAttachmentData(String attachmentData) {
		if (attachmentData == null || attachmentData.trim().isEmpty()) {
			return new ArrayList<>();
		}

		List<AttachmentFileDTO> list = new ArrayList<>();

		String[] items = attachmentData.split("\\|\\|"); // split ||

		for (String item : items) {
			if (item == null || item.trim().isEmpty())
				continue;

			item = item.replace("##", "");

			String[] parts = item.split("::", 2);
			String fileName = parts.length > 0 ? parts[0].trim() : "";
			String desc = parts.length > 1 ? parts[1].trim() : "";

			list.add(new AttachmentFileDTO(fileName, desc));
		}

		return list;
	}

	@Override
	public RfiDetailsDTO getRfiPreview(Long rfiId) {
		List<RfiReportDTO> reportList = rfiRepository.getRfiReportDetails(rfiId);
		
		 String contractor = reportList.get(0).getContractor();
		 
		 String rfiCategory = reportList.get(0).getRfiCategory();

		    Optional<String> companyName =
		            contractRepository.findContractCompanyNameByCreatedUser(contractor);

		    contractor = companyName.isPresent()
		            ? contractor + " - " + companyName.get()
		            : contractor;
		    reportList.get(0).setContractor(contractor);
		    
		RfiReportDTO report = reportList.isEmpty() ? null : reportList.get(0);
		String data = report.getAttachmentData();
		report.setAttachments(parseAttachmentData(data));
		List<MeasurementDTO> measurementDetails =
		        measurementsRepository.findMeasurementByRfiId(rfiId);

		if (measurementDetails == null) {
		    measurementDetails = new ArrayList<>();
		}
		
	    List<MaterialInspectionDetailsDTO> materialDetails = null;
	    List<WorkInspectionDetailsDTO> workDetails = null;
		
		
	    if (rfiCategory != null) {

	        if ("MATERIAL".equalsIgnoreCase(
	        		rfiCategory
	        )) {

	            materialDetails =
	                    rfiRepository
	                            .findMaterialInspectionDetails(rfiId);

	        } else if ("WORK".equalsIgnoreCase(
	        		rfiCategory
	        )) {

	            workDetails =
	                    rfiRepository
	                            .findWorkInspectionDetails(rfiId);
	        }
	    }

		List<ChecklistTableDataDTO> rows =
	            checklistDescriptionRepository.findChecklistItemsByRfiId(rfiId);

	    Map<String, ChecklistsDTO> groupedChecklist = new LinkedHashMap<>();

	    for (ChecklistTableDataDTO row : rows) {

	        String key =
	                row.getRfiDescription() + "|" +
	                row.getEnclosureName();

	        ChecklistsDTO dto = groupedChecklist.computeIfAbsent(
	                key,
	                k -> {
	                    ChecklistsDTO c = new ChecklistsDTO();
	                    c.setRfiDescription(row.getRfiDescription());
	                    c.setEnclosureName(row.getEnclosureName());
	                    c.setGradeOfConcrete(row.getGradeOfConcrete());
	                    c.setChecklist(new ArrayList<>());
	                    return c;
	                });

	        dto.getChecklist().add(
	                new ChecklistItemDTO(
	                        row.getChecklistDescription(),
	                        row.getConStatus(),
	                        row.getAeStatus(),
	                        row.getContractorRemark(),
	                        row.getAeRemark()
	                )
	        );
	    }

	    List<ChecklistsDTO> checklist =
	            new ArrayList<>(groupedChecklist.values());
	    List<EnclosureDTO> enclosures = enclosureRepository.findEnclosuresByRfiId(rfiId);
	    
	    // Load completed validation history.
	    List<Object[]> validationRecords =
	            rfiValidationRepository
	                    .findCompletedValidationHistoryForInspection(rfiId);

	    List<RfiValidationHistoryDTO> validationList = new ArrayList<>();

	    if (validationRecords != null) {
	        for (Object[] row : validationRecords) {

	            validationList.add(new RfiValidationHistoryDTO(
	                    null, // id is not selected by the query
	                    row[0] != null ? row[0].toString() : "", // validationType
	                    row[1] != null ? row[1].toString() : "", // validatorName
	                    row[2] != null ? row[2].toString() : "Pending", // status
	                    row[3] != null ? row[3].toString() : "", // validatedOn
	                    row[4] != null ? row[4].toString() : "", // remarks
	                    row[5] != null ? row[5].toString() : ""  // comment
	            ));
	        }
	    }

		return new RfiDetailsDTO(report, checklist, enclosures, measurementDetails,materialDetails,
	            workDetails,validationList);
	}

	
	
	
	
	
	
	
	
	
	
	


}