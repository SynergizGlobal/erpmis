package com.er.erbackend.rfi.serviceImpl;

import java.io.File;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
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
import java.util.UUID;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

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
import com.er.erbackend.rfi.dto.MeasurementBoqDetailsDTO;
import com.er.erbackend.rfi.dto.MeasurementBoqDetailsProjection;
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
import com.er.erbackend.rfi.dto.ValidationDetailsProjection;
import com.er.erbackend.rfi.dto.ValidationFileProjection;
import com.er.erbackend.rfi.dto.ValidationFilterRequestDto;
import com.er.erbackend.rfi.dto.ValidationSiteImageProjection;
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
	
	
	@Value("${rfi.inspection.images.upload-dir}")
	private String siteImagesUploadDir;

	@Value("${rfi.attachments.upload-dir}")
	private String validationFilesUploadDir;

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

	    RFI rfi = rfiRepository.findById(rfiId)
	            .orElseThrow(() ->
	                    new IllegalArgumentException("RFI not found")
	            );

	    List<Object[]> rows;

	    if (Boolean.TRUE.equals(rfi.getIsUnderEnggRectification())) {

	        rows = rfiValidationRepository.getValidatorsForRectification(
	                contractId.trim(),
	                permissionType,
	                rfiId
	        );

	    } else {

	        rows = rfiValidationRepository.getValidatorsList(
	                contractId.trim(),
	                permissionType,
	                rfiId
	        );
	    }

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
	    validation.setSentByUserId(senderUserId.trim());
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
	    fullRfi.setIsUnderEnggRectification(false);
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
	    
		 // Fetch BOQ details only when billItem is Yes
	    List<MeasurementBoqDetailsDTO> measurementBoqDetails = null;

	    if ("Yes".equalsIgnoreCase(rfi.getBillItem())) {

	        List<MeasurementBoqDetailsProjection> boqResults =
	                rfiRepository.findMeasurementBoqDetails(id);

	        if (boqResults != null && !boqResults.isEmpty()) {

	            measurementBoqDetails = boqResults.stream()
	                    .map(row -> new MeasurementBoqDetailsDTO(
	                            row.getId(),
	                            row.getActivityName(),
	                            row.getBillItemNo(),
	                            row.getBillDescription(),
	                            row.getUnit(),
	                            row.getScope(),
	                            row.getApprovedTillDate(),
	                            row.getQuantityUpdated()
	                    ))
	                    .toList();
	        }
	    }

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
	            measurementBoqDetails,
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
	    	
			rfi.setIsUnderEnggRectification(true);
			rfi.setStatus(EnumRfiStatus.UNDER_ENGG_RECTIFICATION);
			rfi.setEStatus(ESignStatus.CON_SUCCESS);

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

	    if (status == EnumValidation.APPROVED) {
	        validation.setIsValidationCompleted(true);
	    }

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

	    // Load every validation row of this RFI (completed or not) in
	    // chronological order, with their site images and supporting files.
	    List<RfiValidation> validationHistory =
	            rfiValidationRepository
	                    .findByRfi_IdOrderByValidatedOnAsc(
	                            rfi.getId()
	                    );

	    // Rebuild the PDF with the current validation as the final row.
	    validationPdfGenerationService.rebuildPdf(
	            signedPdf,
	            inspectionDetails,
	            validationHistory,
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
	public RfiDetailsDTO getRfiPreview(Long rfiId, Long validationId) {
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
		
		
		 // Fetch BOQ details only when billItem is Yes
	    List<MeasurementBoqDetailsDTO> measurementBoqDetails = null;

	    if ("Yes".equalsIgnoreCase(reportList.get(0).getBillItem())) {

	        List<MeasurementBoqDetailsProjection> boqResults =
	                rfiRepository.findMeasurementBoqDetails(rfiId);

	        if (boqResults != null && !boqResults.isEmpty()) {

	            measurementBoqDetails = boqResults.stream()
	                    .map(row -> new MeasurementBoqDetailsDTO(
	                            row.getId(),
	                            row.getActivityName(),
	                            row.getBillItemNo(),
	                            row.getBillDescription(),
	                            row.getUnit(),
	                            row.getScope(),
	                            row.getApprovedTillDate(),
	                            row.getQuantityUpdated()
	                    ))
	                    .toList();
	        }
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
	 // Load validation history up to the selected validation ID.
	    List<Object[]> validationRecords =
	            rfiValidationRepository
	                    .findValidationHistoryForValidationPreview(
	                            rfiId,
	                            validationId
	                    );

	    List<RfiValidationHistoryDTO> validationList = new ArrayList<>();

	    if (validationRecords != null) {
	        for (Object[] row : validationRecords) {

	            Long historyValidationId =
	                    row[0] != null
	                            ? ((Number) row[0]).longValue()
	                            : null;

	            // Fetch site images for this validation row.
	            List<ValidationSiteImageProjection> siteImages =
	                    historyValidationId != null
	                            ? rfiValidationRepository.findValidationSiteImages(
	                                    historyValidationId,
	                                    rfiId
	                            )
	                            : new ArrayList<>();

	            // Fetch supporting files for this validation row.
	            List<ValidationFileProjection> files =
	                    historyValidationId != null
	                            ? rfiValidationRepository.findValidationFiles(
	                                    historyValidationId,
	                                    rfiId
	                            )
	                            : new ArrayList<>();

	            RfiValidationHistoryDTO historyDTO =
	                    new RfiValidationHistoryDTO(
	                            historyValidationId,
	                            row[1] != null ? row[1].toString() : "",
	                            row[2] != null ? row[2].toString() : "",
	                            row[3] != null ? row[3].toString() : "",
	                            row[4] != null ? row[4].toString() : "Pending",
	                            row[5] != null ? row[5].toString() : "",
	                            row[6] != null ? row[6].toString() : "",
	                            row[7] != null ? row[7].toString() : "Pending",
	                            row[8] != null ? row[8].toString() : "Pending",
	                            siteImages,
	                            files
	                    );

	            validationList.add(historyDTO);
	        }
	    }

		return new RfiDetailsDTO(report, checklist, enclosures, measurementDetails,measurementBoqDetails,materialDetails,
	            workDetails,validationList);
	}

	
	
	
	
	
	@Override
	@Transactional
	public String uploadSiteImages(
	        Long validationId,
	        Long rfiId,
	        List<MultipartFile> files,
	        String uploadedBy) {

	    if (files == null || files.isEmpty()) {
	        throw new RuntimeException("Please select site images to upload.");
	    }

	    List<Path> savedFiles = new ArrayList<>();

	    try {
	        for (MultipartFile file : files) {

	            if (file == null || file.isEmpty()) {
	                continue;
	            }

	            // Get and sanitize original filename
	            String originalName = file.getOriginalFilename();

	            if (originalName == null || originalName.trim().isEmpty()) {
	                originalName = "Unnamed Image";
	            } else {
	                originalName = originalName.replace("\\", "/");
	                originalName = originalName.substring(
	                        originalName.lastIndexOf("/") + 1
	                );
	            }

	            // Extract file extension
	            String extension = "";

	            if (originalName.contains(".")) {
	                extension = originalName.substring(
	                        originalName.lastIndexOf(".")
	                );
	            }

	            // Generate unique filename for physical storage
	            String fileName = UUID.randomUUID() + extension;

	            Path directory = Paths.get(siteImagesUploadDir);

	            Files.createDirectories(directory);

	            Path filePath = directory.resolve(fileName);

	            Files.copy(
	                    file.getInputStream(),
	                    filePath,
	                    StandardCopyOption.REPLACE_EXISTING
	            );

	            savedFiles.add(filePath);

	            // Insert both generated and original filenames
	            int inserted = rfiValidationRepository.insertValidationSiteImage(
	                    validationId,
	                    rfiId,
	                    fileName,
	                    originalName,
	                    uploadedBy
	            );

	            if (inserted == 0) {
	                throw new RuntimeException(
	                        "Invalid validation ID or RFI ID."
	                );
	            }
	        }

	        if (savedFiles.isEmpty()) {
	            throw new RuntimeException("No valid site images selected.");
	        }

	        return "Validation site images uploaded successfully.";

	    } catch (Exception e) {

	        // Remove uploaded files if the operation fails
	        for (Path path : savedFiles) {
	            try {
	                Files.deleteIfExists(path);
	            } catch (IOException ignored) {
	            }
	        }

	        throw new RuntimeException(
	                "Failed to upload validation site images: " + e.getMessage(),
	                e
	        );
	    }
	}
	
	
	@Override
	@Transactional
	public String uploadValidationFiles(
	        Long validationId,
	        Long rfiId,
	        List<MultipartFile> files,
	        String description,
	        String uploadedBy) {

	    if (files == null || files.isEmpty()) {
	        throw new RuntimeException("Please select files to upload.");
	    }

	    // Description is mandatory
	    if (description == null || description.trim().isEmpty()) {
	        throw new RuntimeException(
	                "Please enter a description for the supporting files."
	        );
	    }

	    description = description.trim();

	    List<Path> savedFiles = new ArrayList<>();

	    try {
	        for (MultipartFile file : files) {

	            if (file == null || file.isEmpty()) {
	                continue;
	            }

	            // Get and sanitize original filename
	            String originalName = file.getOriginalFilename();

	            if (originalName == null || originalName.trim().isEmpty()) {
	                originalName = "Unnamed File";
	            } else {
	                originalName = originalName.replace("\\", "/");
	                originalName = originalName.substring(
	                        originalName.lastIndexOf("/") + 1
	                );
	            }

	            // Extract file extension
	            String extension = "";

	            if (originalName.contains(".")) {
	                extension = originalName.substring(
	                        originalName.lastIndexOf(".")
	                );
	            }

	            // Generate unique filename for physical storage
	            String fileName = UUID.randomUUID() + extension;

	            Path directory = Paths.get(validationFilesUploadDir);

	            Files.createDirectories(directory);

	            Path filePath = directory.resolve(fileName);

	            Files.copy(
	                    file.getInputStream(),
	                    filePath,
	                    StandardCopyOption.REPLACE_EXISTING
	            );

	            savedFiles.add(filePath);

	            // Insert both generated and original filenames
	            int inserted = rfiValidationRepository.insertValidationFile(
	                    validationId,
	                    rfiId,
	                    fileName,
	                    originalName,
	                    description,
	                    uploadedBy
	            );

	            if (inserted == 0) {
	                throw new RuntimeException(
	                        "Invalid validation ID or RFI ID."
	                );
	            }
	        }

	        if (savedFiles.isEmpty()) {
	            throw new RuntimeException("No valid files selected.");
	        }

	        return "Validation files uploaded successfully.";

	    } catch (Exception e) {

	        // Remove uploaded files if the operation fails
	        for (Path path : savedFiles) {
	            try {
	                Files.deleteIfExists(path);
	            } catch (IOException ignored) {
	            }
	        }

	        throw new RuntimeException(
	                "Failed to upload validation files: " + e.getMessage(),
	                e
	        );
	    }
	}
	
	
	
	@Override
	@Transactional
	public String deleteValidationSiteImage(Long id) {

	    String fileName =
	            rfiValidationRepository.findValidationSiteImageName(id);

	    if (fileName == null) {
	        throw new RuntimeException("Site image not found.");
	    }

	    int deleted =
	            rfiValidationRepository.deleteValidationSiteImage(id);

	    if (deleted == 0) {
	        throw new RuntimeException("Site image record not found.");
	    }

	    Path directory = Paths.get(siteImagesUploadDir)
	            .toAbsolutePath().normalize();

	    Path filePath = directory.resolve(fileName)
	            .normalize();

	    if (!filePath.startsWith(directory)) {
	        throw new RuntimeException("Invalid file path.");
	    }

	    try {
	        Files.deleteIfExists(filePath);
	    } catch (IOException e) {
	        throw new RuntimeException(
	                "Failed to delete site image from storage.", e
	        );
	    }

	    return "Site image deleted successfully.";
	}
	
	
	
	@Override
	@Transactional
	public String deleteValidationFile(Long id) {

	    String fileName =
	            rfiValidationRepository.findValidationFileName(id);

	    if (fileName == null) {
	        throw new RuntimeException("Validation file not found.");
	    }

	    int deleted =
	            rfiValidationRepository.deleteValidationFile(id);

	    if (deleted == 0) {
	        throw new RuntimeException("Validation file record not found.");
	    }

	    Path directory = Paths.get(validationFilesUploadDir)
	            .toAbsolutePath().normalize();

	    Path filePath = directory.resolve(fileName)
	            .normalize();

	    if (!filePath.startsWith(directory)) {
	        throw new RuntimeException("Invalid file path.");
	    }

	    try {
	        Files.deleteIfExists(filePath);
	    } catch (IOException e) {
	        throw new RuntimeException(
	                "Failed to delete validation file from storage.", e
	        );
	    }

	    return "Validation file deleted successfully.";
	}
	
	
	
	@Override
	@Transactional
	public Map<String, Object> getValidationDetails(Long validationId) {

	    // Fetch validation record along with RFI details.
	    ValidationDetailsProjection validation =
	            rfiValidationRepository.findValidationDetails(validationId)
	                    .orElseThrow(() ->
	                            new ResponseStatusException(
	                                    HttpStatus.NOT_FOUND,
	                                    "Validation record not found."
	                            )
	                    );

	    Long rfiId = validation.getRfiId();

	    // Fetch site images.
	    List<ValidationSiteImageProjection> siteImages =
	            rfiValidationRepository.findValidationSiteImages(
	                    validationId,
	                    rfiId
	            );

	    // Fetch supporting files.
	    List<ValidationFileProjection> files =
	            rfiValidationRepository.findValidationFiles(
	                    validationId,
	                    rfiId
	            );

	    // Prepare response.
	    Map<String, Object> response = new LinkedHashMap<>();

	    response.put("validationId", validation.getValidationId());
	    response.put("rfiId", rfiId);
	    response.put("rfiNumber", validation.getRfiNumber());
	    response.put("rfiCategory", validation.getRfiCategory());
	    response.put("projectName", validation.getProjectName());
	    response.put("contractName", validation.getContractName());
	    response.put("rfiReOpened", validation.getRfiReOpened());

	    // Include reopen reason only when the RFI is reopened.
	    if (Boolean.TRUE.equals(validation.getRfiReOpened())) {
	        response.put("reopenReason", validation.getReopenReason());
	    }

	    response.put("siteImages", siteImages);
	    response.put("files", files);

	    return response;
	}
	



	@Override
	@Transactional
	public ResponseEntity<Resource> viewValidationSiteImage(Long id) {

	    String fileName = rfiValidationRepository.findSiteImageNameById(id);

	    if (fileName == null || fileName.isBlank()) {
	        throw new ResponseStatusException(
	                HttpStatus.NOT_FOUND, "Site image not found."
	        );
	    }

	    return serveValidationFile(siteImagesUploadDir, fileName);
	}


	@Override
	@Transactional
	public ResponseEntity<Resource> viewValidationFile(Long id) {

	    String fileName = rfiValidationRepository.findValidationFileNameById(id);

	    if (fileName == null || fileName.isBlank()) {
	        throw new ResponseStatusException(
	                HttpStatus.NOT_FOUND, "Uploaded file not found."
	        );
	    }

	    return serveValidationFile(validationFilesUploadDir, fileName);
	}


	private ResponseEntity<Resource> serveValidationFile(
	        String uploadDir,
	        String fileName) {

	    try {
	        Path directory = Paths.get(uploadDir).toAbsolutePath().normalize();
	        Path filePath = directory.resolve(fileName).normalize();

	        // Prevent path traversal.
	        if (!filePath.startsWith(directory) || !Files.isRegularFile(filePath)) {
	            throw new ResponseStatusException(
	                    HttpStatus.NOT_FOUND, "File not found."
	            );
	        }

	        Resource resource = new UrlResource(filePath.toUri());

	        String contentType = Files.probeContentType(filePath);

	        if (contentType == null) {
	            contentType = MediaType.APPLICATION_OCTET_STREAM_VALUE;
	        }

	        return ResponseEntity.ok()
	                .contentType(MediaType.parseMediaType(contentType))
	                .header(
	                        HttpHeaders.CONTENT_DISPOSITION,
	                        ContentDisposition.inline()
	                                .filename(fileName)
	                                .build()
	                                .toString()
	                )
	                .body(resource);

	    } catch (ResponseStatusException e) {
	        throw e;
	    } catch (Exception e) {
	        throw new ResponseStatusException(
	                HttpStatus.INTERNAL_SERVER_ERROR,
	                "Unable to view uploaded file."
	        );
	    }
	}
	
	
	
	
	


}