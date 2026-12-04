package com.er.erbackend.rfi.serviceImpl;

import java.io.File;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import com.er.erbackend.rfi.constants.ESignStatus;
import com.er.erbackend.rfi.constants.EnumRfiStatus;
import com.er.erbackend.rfi.constants.EnumValidation;
import com.er.erbackend.rfi.constants.InspectionWorkFlowStatus;
import com.er.erbackend.rfi.dto.AttachmentFileDTO;
import com.er.erbackend.rfi.dto.ChecklistItemDTO;
import com.er.erbackend.rfi.dto.ChecklistTableDataDTO;
import com.er.erbackend.rfi.dto.ChecklistsDTO;
import com.er.erbackend.rfi.dto.ContractFilterDto;
import com.er.erbackend.rfi.dto.DescriptionEnclosureDTO;
import com.er.erbackend.rfi.dto.EnclosureDTO;
import com.er.erbackend.rfi.dto.GetRfiDTO;
import com.er.erbackend.rfi.dto.MaterialInspectionDetailsDTO;
import com.er.erbackend.rfi.dto.MeasurementDTO;
import com.er.erbackend.rfi.dto.ProjectFilterDto;
import com.er.erbackend.rfi.dto.RfiAttachmentDTO;
import com.er.erbackend.rfi.dto.RfiCategoryFilterDto;
import com.er.erbackend.rfi.dto.RfiCategoryPermissionDto;
import com.er.erbackend.rfi.dto.RfiChecklistItemDTO;
import com.er.erbackend.rfi.dto.RfiChecklistItemProjection;
import com.er.erbackend.rfi.dto.RfiDTO;
import com.er.erbackend.rfi.dto.RfiDetailsDTO;
import com.er.erbackend.rfi.dto.RfiEnclosureChecklistDTO;
import com.er.erbackend.rfi.dto.RfiInspectionDetailDTO;
import com.er.erbackend.rfi.dto.RfiReportDTO;
import com.er.erbackend.rfi.dto.RfiStatusProjection;
import com.er.erbackend.rfi.dto.RfiValidateDTO;
import com.er.erbackend.rfi.dto.RfiValidationHistoryDTO;
import com.er.erbackend.rfi.dto.RfiValidatorDTO;
import com.er.erbackend.rfi.dto.ValidationAccessResponseDto;
import com.er.erbackend.rfi.dto.ValidationFilterRequestDto;
import com.er.erbackend.rfi.dto.WorkInspectionDetailsDTO;
import com.er.erbackend.rfi.entity.RFI;
import com.er.erbackend.rfi.entity.RFIInspectionDetails;
import com.er.erbackend.rfi.entity.RfiValidation;
import com.er.erbackend.rfi.repository.ChecklistDescriptionRepository;
import com.er.erbackend.rfi.repository.MeasurementsRepository;
import com.er.erbackend.rfi.repository.RFIEnclosureRepository;
import com.er.erbackend.rfi.repository.RFIInspectionChecklistRepository;
import com.er.erbackend.rfi.repository.RFIInspectionDetailsRepository;
import com.er.erbackend.rfi.repository.RFIRepository;
import com.er.erbackend.rfi.repository.RfiAttachmentRepository;
import com.er.erbackend.rfi.repository.RfiContractRepository;
import com.er.erbackend.rfi.repository.RfiContractorRepository;
import com.er.erbackend.rfi.repository.RfiDescriptionRepository;
import com.er.erbackend.rfi.repository.RfiValidationRepository;
import com.er.erbackend.rfi.service.RfiValidationService;
import com.er.erbackend.rfi.service.ValidationPdfGenerationService;
import com.er.erbackend.service.NotificationService;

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
	private final RfiContractorRepository contractorRepo;
	private final ValidationPdfGenerationService validationPdfGenerationService;
	private final RfiDescriptionRepository rfiDescriptionRepository;
	private final NotificationService notificationService;
	private final RfiAttachmentRepository rfiAttachmentRepository;
	
	private final RFIInspectionChecklistRepository rfiChecklistItemRepository;
	
    @Value("${rfi.pdf.storage-path}")
    private String pdfStoragePath;
		
	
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
	


	
	// Updated service-method snippets from the supplied service file.
	// Existing package/import/class declarations were not present in the supplied snippet.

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
		    

			Long rfiId = request.getRfiId() != null && request.getRfiId() > 0 ? request.getRfiId() : null;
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
		        return rfiValidationRepository.getRfiValidationsItAdmin(rfiId, projectId, contractId, rfiCategory);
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
		                    rfiValidationRepository.getRfiValidationsSentToUser(rfiId, userId, projectId, contractId, rfiCategory));
		        }

		        if (permissions.isCanVerify()) {
		            result.addAll(
		                    rfiValidationRepository.getRfiValidationsAssignedToEngineer(rfiId, userId, projectId, contractId, rfiCategory));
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

		        return rfiValidationRepository.getRfiValidationsByContracts(rfiId, contracts, projectId, contractId, rfiCategory);
		    }

		    // 4. Data Admin
		    if (isDataAdmin) {
		        List<String> contracts =
		                rfiValidationRepository.findAssignedContractIds(userId);

		        if (contracts == null || contracts.isEmpty()) {
		            return Collections.emptyList();
		        }

		        return rfiValidationRepository.getRfiValidationsByContracts(rfiId, contracts, projectId, contractId, rfiCategory);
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

		    Long rfiId = request.getRfiId() != null && request.getRfiId() > 0 ? request.getRfiId() : null;
		    String contractId = normalizeFilter(request.getContractId());
		    String rfiCategory = normalizeFilter(request.getRfiCategory());

		    boolean isItAdmin = "IT Admin".equalsIgnoreCase(userRole);
		    boolean isDataAdmin = "Data Admin".equalsIgnoreCase(userRole);
		    boolean isHod = "HOD".equalsIgnoreCase(userType);

		    // 1. IT Admin
		    if (isItAdmin) {
		        return rfiValidationRepository.getValidationProjectsItAdmin(rfiId, contractId, rfiCategory);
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
		                    rfiValidationRepository.getValidationProjectsSentToUser(rfiId, userId, contractId, rfiCategory));
		        }

		        if (permissions.isCanVerify()) {
		            result.addAll(
		                    rfiValidationRepository
		                            .getValidationProjectsAssignedToEngineer(rfiId, userId, contractId, rfiCategory));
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
		                .getValidationProjectsByAssignedContracts(rfiId, contracts, contractId, rfiCategory);
		    }

		    // 4. Data Admin
		    if (isDataAdmin) {
		        List<String> contracts =
		                rfiValidationRepository.findAssignedContractIds(userId);

		        if (contracts == null || contracts.isEmpty()) {
		            return Collections.emptyList();
		        }

		        return rfiValidationRepository
		                .getValidationProjectsByAssignedContracts(rfiId, contracts, contractId, rfiCategory);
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

	    Long rfiId = request.getRfiId() != null && request.getRfiId() > 0 ? request.getRfiId() : null;
	    String projectId = normalizeFilter(request.getProjectId());
	    String rfiCategory = normalizeFilter(request.getRfiCategory());

	    boolean isItAdmin = "IT Admin".equalsIgnoreCase(userRole);
	    boolean isDataAdmin = "Data Admin".equalsIgnoreCase(userRole);
	    boolean isHod = "HOD".equalsIgnoreCase(userType);

	    // 1. IT Admin
	    if (isItAdmin) {
	        return rfiValidationRepository.getValidationContractsItAdmin(rfiId, projectId, rfiCategory);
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
	                    rfiValidationRepository.getValidationContractsSentToUser(rfiId, userId, projectId, rfiCategory));
	        }

	        if (permissions.isCanVerify()) {
	            result.addAll(
	                    rfiValidationRepository
	                            .getValidationContractsAssignedToEngineer(rfiId, userId, projectId, rfiCategory));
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
	                .getValidationContractsByAssignedContracts(rfiId, contracts, projectId, rfiCategory);
	    }

	    // 4. Data Admin
	    if (isDataAdmin) {
	        List<String> contracts =
	                rfiValidationRepository.findAssignedContractIds(userId);

	        if (contracts == null || contracts.isEmpty()) {
	            return Collections.emptyList();
	        }

	        return rfiValidationRepository
	                .getValidationContractsByAssignedContracts(rfiId, contracts, projectId, rfiCategory);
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

	    Long rfiId = request.getRfiId() != null && request.getRfiId() > 0 ? request.getRfiId() : null;
	    String projectId = normalizeFilter(request.getProjectId());
	    String contractId = normalizeFilter(request.getContractId());

	    boolean isItAdmin = "IT Admin".equalsIgnoreCase(userRole);
	    boolean isDataAdmin = "Data Admin".equalsIgnoreCase(userRole);
	    boolean isHod = "HOD".equalsIgnoreCase(userType);

	    // 1. IT Admin
	    if (isItAdmin) {
	        return rfiValidationRepository
	                .getValidationRfiCategoriesItAdmin(rfiId, projectId, contractId);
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
	                    rfiValidationRepository.getValidationCategoriesSentToUser(rfiId, userId, projectId, contractId));
	        }

	        if (permissions.isCanVerify()) {
	            result.addAll(
	                    rfiValidationRepository
	                            .getValidationCategoriesAssignedToEngineer(rfiId, userId, projectId, contractId));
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
	                .getValidationRfiCategoriesByAssignedContracts(rfiId, contracts, projectId, contractId);
	    }

	    // 4. Data Admin
	    if (isDataAdmin) {
	        List<String> contracts =
	                rfiValidationRepository.findAssignedContractIds(userId);

	        if (contracts == null || contracts.isEmpty()) {
	            return Collections.emptyList();
	        }

	        return rfiValidationRepository
	                .getValidationRfiCategoriesByAssignedContracts(rfiId, contracts, projectId, contractId);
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
	        String validationType,
	        String senderUserId,
	        String senderUserName) {

	    if (sentToUserId == null || sentToUserId.trim().isEmpty()) {
	        return "Please select a validator.";
	    }

	    if (validationType == null || validationType.trim().isEmpty()) {
	        return "Please select a validation type.";
	    }

	    if (senderUserId == null || senderUserId.isBlank()
	            || senderUserName == null || senderUserName.isBlank()) {
	        return "Sender session information is missing.";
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

	    // =====================================================
	    // SEND NOTIFICATION TO THE SELECTED VALIDATOR
	    // =====================================================

	    try {
	        String rfiNumber = fullRfi.getRfi_Id() != null
	                && !fullRfi.getRfi_Id().isBlank()
	                ? fullRfi.getRfi_Id()
	                : String.valueOf(fullRfi.getId());

	        String validatorName =
	                sentToUserName != null && !sentToUserName.isBlank()
	                        ? sentToUserName.trim()
	                        : "Validator";

	        String notificationTitle = "RFI Sent for Validation";

	        String notificationBody =
	                "RFI " + rfiNumber
	                + " has been sent to you for "
	                + validationType.trim().toUpperCase()
	                + " validation by "
	                + senderUserName.trim() + ".";

	        String redirectUrl = "/rfi/validation/" + fullRfi.getId();

	        Map<String, String> notificationData = new HashMap<>();

	        notificationData.put("type", "RFI_SENT_FOR_VALIDATION");
	        notificationData.put("referenceId", String.valueOf(fullRfi.getId()));
	        notificationData.put("referenceType", "RFI");
	        notificationData.put("redirectUrl", redirectUrl);
	        notificationData.put("validationType", validationType.trim().toUpperCase());
	        notificationData.put("senderUserId", senderUserId);
	        notificationData.put("senderUserName", senderUserName.trim());

	        notificationService.notifyUsers(
	                Collections.singletonList(sentToUserId.trim()),
	                notificationTitle,
	                notificationBody,
	                "RFI_SENT_FOR_VALIDATION",
	                String.valueOf(fullRfi.getId()),
	                "RFI",
	                redirectUrl,
	                notificationData
	        );

	    } catch (Exception ex) {
	        ex.printStackTrace();
	    }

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
	
	
	
	private void addUserIds(Set<String> recipientUserIds, String userIds) {
	    if (userIds == null || userIds.isBlank()) {
	        return;
	    }

	    Arrays.stream(userIds.split(","))
	            .map(String::trim)
	            .filter(userId -> !userId.isEmpty())
	            .forEach(recipientUserIds::add);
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
	    
	    

	 // ====================================================
	 // SEND VALIDATION RESULT NOTIFICATIONS
	 // ====================================================

	 try {
	     String rfiNumber = rfi.getRfi_Id();
	     String validatorName = dto.getValidatedByUserName();

	     if (validatorName == null || validatorName.isBlank()) {
	         validatorName = "The validator";
	     }

	     String action = dto.getAction().name();

	     // Separate recipients based on their redirect URL.
	     Set<String> assignedUserIds = new LinkedHashSet<>();
	     Set<String> otherRecipientUserIds = new LinkedHashSet<>();

	     // Assigned users should redirect to /rfi/validation/{id}.
	     addUserIds(assignedUserIds, rfi.getAssignedPersonUserId());

	     // For normal validation results, creator and representative
	     // should redirect to /rfi/log/{id}.
	     if (!returnedForClarification) {
	         addUserIds(otherRecipientUserIds, rfi.getCreatedByUserId());
	         addUserIds(otherRecipientUserIds, rfi.getUserIdOfRepresentative());
	     }

	     String title;
	     String body;
	     String notificationType;

	     if (returnedForClarification) {
	         title = "RFI Returned for Rectification";

	         body = "RFI " + rfiNumber
	                 + " has been returned for rectification by "
	                 + validatorName + "."
	                 + (dto.getComment() != null
	                    && !dto.getComment().isBlank()
	                         ? " Remarks: " + dto.getComment()
	                         : "");

	         notificationType = "RFI_RETURNED_FOR_RECTIFICATION";

	     } else {
	         title = "RFI Validation Completed";

	         body = "RFI " + rfiNumber
	                 + " has been validated by "
	                 + validatorName
	                 + ". Validation action: " + action + ".";

	         notificationType = "RFI_VALIDATION_COMPLETED";
	     }

	     // ----------------------------------------------------
	     // Notify assigned users -> /rfi/validation/{id}
	     // ----------------------------------------------------
	     if (!assignedUserIds.isEmpty()) {
	         String redirectUrl = "/rfi/validation/" + rfi.getId();

	         Map<String, String> notificationData = new HashMap<>();
	         notificationData.put("type", notificationType);
	         notificationData.put("referenceId", String.valueOf(rfi.getId()));
	         notificationData.put("referenceType", "RFI");
	         notificationData.put("redirectUrl", redirectUrl);
	         notificationData.put("action", action);
	         notificationData.put("validatorName", validatorName);

	         notificationService.notifyUsers(
	                 assignedUserIds,
	                 title,
	                 body,
	                 notificationType,
	                 String.valueOf(rfi.getId()),
	                 "RFI",
	                 redirectUrl,
	                 notificationData
	         );
	     }

	     // ----------------------------------------------------
	     // Notify creator and representative -> /rfi/log/{id}
	     // Only for normal validation results.
	     // ----------------------------------------------------
	     if (!otherRecipientUserIds.isEmpty()) {
	         String redirectUrl = "/rfi/log/" + rfi.getId();

	         Map<String, String> notificationData = new HashMap<>();
	         notificationData.put("type", notificationType);
	         notificationData.put("referenceId", String.valueOf(rfi.getId()));
	         notificationData.put("referenceType", "RFI");
	         notificationData.put("redirectUrl", redirectUrl);
	         notificationData.put("action", action);
	         notificationData.put("validatorName", validatorName);

	         notificationService.notifyUsers(
	                 otherRecipientUserIds,
	                 title,
	                 body,
	                 notificationType,
	                 String.valueOf(rfi.getId()),
	                 "RFI",
	                 redirectUrl,
	                 notificationData
	         );
	     }

	 } catch (Exception ex) {
	     ex.printStackTrace();
	 }
	    
	    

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

		    String contractId = reportList.get(0).getContractId();

		    List<String> companyNames =
		    		contractorRepo.findContractorNameByContractId(contractId);

		    if (companyNames != null && !companyNames.isEmpty()) {
		        String companyName = companyNames.get(0);

		        contractor = contractor + " - " + companyName;
		    }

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