package com.er.erbackend.rfi.serviceImpl;

import java.io.File;
import java.io.IOException;
import java.math.BigDecimal;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.concurrent.ThreadLocalRandom;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.server.ResponseStatusException;

import com.er.erbackend.entity.User;
import com.er.erbackend.rfi.constants.EnumRfiStatus;
import com.er.erbackend.rfi.constants.RfiCategory;
import com.er.erbackend.rfi.dto.AssignPersonDTO;
import com.er.erbackend.rfi.dto.BillItemDTO;
import com.er.erbackend.rfi.dto.BillItemSelectorDTO;
import com.er.erbackend.rfi.dto.BulkSubmissionResult;
import com.er.erbackend.rfi.dto.ContractDropdownDTO;
import com.er.erbackend.rfi.dto.ContractFilterDto;
import com.er.erbackend.rfi.dto.ContractInfoProjection;
import com.er.erbackend.rfi.dto.DescriptionEnclosureDTO;
import com.er.erbackend.rfi.dto.EngineerUserDTO;
import com.er.erbackend.rfi.dto.InspectionItemProjection;
import com.er.erbackend.rfi.dto.InspectionSubCategoryProjection;
import com.er.erbackend.rfi.dto.InspectionTypeProjection;
import com.er.erbackend.rfi.dto.MaterialFilterDto;
import com.er.erbackend.rfi.dto.MaterialInspectionDetailsDTO;
import com.er.erbackend.rfi.dto.MeasurementBoqDetailsDTO;
import com.er.erbackend.rfi.dto.MeasurementBoqDetailsProjection;
import com.er.erbackend.rfi.dto.MeasurementDTO;
import com.er.erbackend.rfi.dto.PmisP6ActivityDTO;
import com.er.erbackend.rfi.dto.ProjectDTO;
import com.er.erbackend.rfi.dto.ProjectFilterDto;
import com.er.erbackend.rfi.dto.QualitySafetyFilterDto;
import com.er.erbackend.rfi.dto.RFI_DTO;
import com.er.erbackend.rfi.dto.RfiAttachmentDTO;
import com.er.erbackend.rfi.dto.RfiCategoryPermissionDto;
import com.er.erbackend.rfi.dto.RfiDTO;
import com.er.erbackend.rfi.dto.RfiDescriptionDTO;
import com.er.erbackend.rfi.dto.RfiFilterRequestDto;
import com.er.erbackend.rfi.dto.RfiHomeAccessDto;
import com.er.erbackend.rfi.dto.RfiInspectionDetailsDTO;
import com.er.erbackend.rfi.dto.RfiListDTO;
import com.er.erbackend.rfi.dto.RfiListRfiCategoryBased;
import com.er.erbackend.rfi.dto.RfiMenuAccessDto;
import com.er.erbackend.rfi.dto.RfiMenuPermissionProjection;
import com.er.erbackend.rfi.dto.RfiValidationHistoryDTO;
import com.er.erbackend.rfi.dto.RfiValidatorDTO;
import com.er.erbackend.rfi.dto.StructureFilterDto;
import com.er.erbackend.rfi.dto.StructureTypeFilterDto;
import com.er.erbackend.rfi.dto.TaskCodeRequestDto;
import com.er.erbackend.rfi.dto.TestFilterDto;
import com.er.erbackend.rfi.dto.UserDTO;
import com.er.erbackend.rfi.dto.ValidationFileProjection;
import com.er.erbackend.rfi.dto.ValidationSiteImageProjection;
import com.er.erbackend.rfi.dto.WorkInspectionDetailsDTO;
import com.er.erbackend.rfi.entity.AssignExecutiveLog;
import com.er.erbackend.rfi.entity.MaterialsRfi;
import com.er.erbackend.rfi.entity.Measurements;
import com.er.erbackend.rfi.entity.RFI;
import com.er.erbackend.rfi.entity.RfiDescription;
import com.er.erbackend.rfi.entity.RfiValidation;
import com.er.erbackend.rfi.repository.AssignExecutiveLogRepository;
import com.er.erbackend.rfi.repository.MeasurementsRepository;
import com.er.erbackend.rfi.repository.RFIInspectionDetailsRepository;
import com.er.erbackend.rfi.repository.RFIRepository;
import com.er.erbackend.rfi.repository.RfiAttachmentRepository;
import com.er.erbackend.rfi.repository.RfiContractRepository;
import com.er.erbackend.rfi.repository.RfiContractorRepository;
import com.er.erbackend.rfi.repository.RfiDescriptionRepository;
import com.er.erbackend.rfi.repository.RfiLoginRepository;
import com.er.erbackend.rfi.repository.RfiP6ActivityRepository;
import com.er.erbackend.rfi.repository.RfiProjectRepository;
import com.er.erbackend.rfi.repository.RfiStructureRepository;
import com.er.erbackend.rfi.repository.RfiSwrUserRepository;
import com.er.erbackend.rfi.repository.RfiValidationRepository;
import com.er.erbackend.rfi.service.NoRfiInspectionPdfService;
import com.er.erbackend.rfi.service.RFIService;
import com.er.erbackend.service.NotificationService;

import lombok.RequiredArgsConstructor;



@Service
@RequiredArgsConstructor
public class RFIServiceImpl implements RFIService {

	private final RFIRepository rfiRepository;

	private final RfiProjectRepository projectRepository;

	private final RfiContractRepository contractRepository;

	private final RfiStructureRepository structureRepository;

	private final RfiP6ActivityRepository p6ActivityRepository;

	private final RfiLoginRepository loginRepo;

	private final RfiDescriptionRepository rfiDescriptionRepository;

	private final MeasurementsRepository measurementsRepository;

	private final RfiAttachmentRepository rfiAttachmentRepository;

	private final AssignExecutiveLogRepository assignExecutiveRepository;

	private final RfiContractorRepository contractorRepo;

	private final RFIInspectionDetailsRepository inspectionRepository;

	private final RfiValidationRepository rfiValidationRepository;

	private final NotificationService notificationService;
	
	private final com.er.erbackend.service.TestGenerationEngineService testGenerationEngineService;

	private final RfiSwrUserRepository userRepository;

    private static final Pattern LAYER_PATTERN = Pattern.compile("^Layer\\s+(\\d+)$", Pattern.CASE_INSENSITIVE);

    private final NoRfiInspectionPdfService pdfService;

    @Value("${rfi.pdf.storage-path}")
    private String pdfStoragePath;


    @Value("${rfi.attachments.upload-dir}")
    private String attachmentsUploadDir;

			@Transactional(readOnly = true)
			public RfiMenuAccessDto getRfiMenuAccess(
			        String userRole,
			        String userType,
			        String userId) {

			    RfiMenuAccessDto access = new RfiMenuAccessDto();

			    // ===================================================
			    // 1. ROLE CHECKS
			    // ===================================================

			    boolean isAdmin =
			            "IT Admin".equalsIgnoreCase(userRole)
			            || "Super User".equalsIgnoreCase(userRole);

			    boolean isDataAdmin =
			            "Data Admin".equalsIgnoreCase(userRole)
			            || "HOD".equalsIgnoreCase(userType)
			            || "DyHOD".equalsIgnoreCase(userType);



			    // ====================================================
			    // 2. IT ADMIN / SUPER USER
			    // All RFI menus are available.
			    // ====================================================

			    if (isAdmin) {
			        access.setShowHome(true);
			        access.setShowMaterialRfi(true);
			        access.setShowWorkRfi(true);
			        access.setShowQualitySafetyRfi(true);
			        access.setShowInspection(true);
			        access.setShowValidation(true);
			        access.setShowRfiLog(true);
			        access.setShowAssignExecutive(true);
			        access.setShowReferenceForms(true);

			        return access;
			    }

			    // ====================================================
			    // 3. FETCH USER PERMISSIONS
			    // ====================================================

			    List<RfiMenuPermissionProjection> permissions =
			            userId == null || userId.isBlank()
			                    ? Collections.emptyList()
			                    : rfiRepository.findRfiMenuPermissions(userId);

			    if (permissions == null) {
			        permissions = Collections.emptyList();
			    }

			    // ====================================================
			    // 4. CATEGORY-SPECIFIC CREATE PERMISSIONS
			    // ====================================================

			    boolean canCreateMaterial =
			            hasCategoryPermission(
			                    permissions, "MATERIAL", "CREATE");

			    boolean canCreateWork =
			            hasCategoryPermission(
			                    permissions, "WORK", "CREATE");

			    boolean canCreateQualitySafety =
			            hasCategoryPermission(
			                    permissions, "QUALITY_OR_SAFETY", "CREATE");

			    // ====================================================
			    // 5. CATEGORY-SPECIFIC VIEW PERMISSIONS
			    // ====================================================

			    boolean canViewMaterial =
			            hasCategoryPermission(
			                    permissions, "MATERIAL", "VIEW");

			    boolean canViewWork =
			            hasCategoryPermission(
			                    permissions, "WORK", "VIEW");

			    boolean canViewQualitySafety =
			            hasCategoryPermission(
			                    permissions, "QUALITY_OR_SAFETY", "VIEW");

			    // ====================================================
			    // 6. SHOW CATEGORY MENU IF CREATE OR VIEW IS ENABLED
			    // ====================================================

			    boolean showMaterialRfi =
			            canCreateMaterial || canViewMaterial;

			    boolean showWorkRfi =
			            canCreateWork || canViewWork;

			    boolean showQualitySafetyRfi =
			            canCreateQualitySafety || canViewQualitySafety;

			    // ====================================================
			    // 7. GENERAL PERMISSIONS
			    // ====================================================

			    boolean canCreate =
			            hasAnyPermission(permissions, "CREATE");

			    boolean canInspect =
			            hasAnyPermission(permissions, "INSPECT");

			    boolean canVerify =
			            hasAnyPermission(permissions, "VERIFY");

			    boolean canValidate =
			            hasAnyPermission(permissions, "VALIDATE");

			    boolean canView =
			            hasAnyPermission(permissions, "VIEW");


			    boolean canValidateWork =
			            hasCategoryPermission(permissions, "WORK", "VALIDATE");

			    boolean canValidateQualitySafety =
			            hasCategoryPermission(
			                    permissions, "QUALITY_OR_SAFETY", "VALIDATE");


			    boolean hasAccessToAssignExecutive =
			            "HOD".equalsIgnoreCase(userType)
			            || "DyHOD".equalsIgnoreCase(userType)
			            || (
			                "Data Admin".equalsIgnoreCase(userRole)
			                && (canValidateWork || canValidateQualitySafety)
			            )
			            || isAdmin;

			    boolean hasAccessToRefForm =
			            (
			                "Data Admin".equalsIgnoreCase(userRole)
			                && (canCreateWork || canCreateQualitySafety)
			            )
			            || isAdmin;



			    // ====================================================
			    // 8. DATA ADMIN / HOD / DYHOD
			    // ====================================================

			    if (isDataAdmin) {

			        access.setShowHome(true);
			        access.setShowInspection(true);
			        access.setShowValidation(canValidate);
			        access.setShowRfiLog(true);

			        // Category-specific CREATE OR VIEW access.
			        access.setShowMaterialRfi(showMaterialRfi);
			        access.setShowWorkRfi(showWorkRfi);
			        access.setShowQualitySafetyRfi(showQualitySafetyRfi);
			        access.setShowAssignExecutive(hasAccessToAssignExecutive);
			        access.setShowReferenceForms(hasAccessToRefForm);

			        return access;
			    }

			    // ====================================================
			    // 9. REGULAR USERS
			    // ====================================================

			    // Show each category only when its own permission allows it.
			    access.setShowMaterialRfi(showMaterialRfi);
			    access.setShowWorkRfi(showWorkRfi);
			    access.setShowQualitySafetyRfi(showQualitySafetyRfi);

			    // Home and Inspection visibility.
			    access.setShowHome(
			            canCreate || canInspect || canVerify);

			    access.setShowInspection(
			            canCreate || canInspect || canVerify);

			    // Validation is available to validators and engineers.
			    access.setShowValidation(
			            canValidate || canVerify);

			    // RFI Log is available for any RFI permission.
			    access.setShowRfiLog(
			            canCreate
			            || canInspect
			            || canVerify
			            || canValidate
			            || canView);

			    access.setShowAssignExecutive(hasAccessToAssignExecutive);
			    access.setShowReferenceForms(hasAccessToRefForm);

			    return access;
			}


			// ====================================================
			// CHECK WHETHER ANY PERMISSION IS ENABLED
			// ====================================================

			private boolean hasAnyPermission(
			        List<RfiMenuPermissionProjection> permissions,
			        String permission) {

			    if (permissions == null || permission == null) {
			        return false;
			    }

			    for (RfiMenuPermissionProjection p : permissions) {

			        if (p == null) {
			            continue;
			        }

			        switch (permission.trim().toUpperCase(Locale.ROOT)) {

			            case "CREATE":
			                if (Boolean.TRUE.equals(p.getCanCreate())) {
			                    return true;
			                }
			                break;

			            case "INSPECT":
			                if (Boolean.TRUE.equals(p.getCanInspect())) {
			                    return true;
			                }
			                break;

			            case "VERIFY":
			                if (Boolean.TRUE.equals(p.getCanVerify())) {
			                    return true;
			                }
			                break;

			            case "VALIDATE":
			                if (Boolean.TRUE.equals(p.getCanValidate())) {
			                    return true;
			                }
			                break;

			            case "VIEW":
			                if (Boolean.TRUE.equals(p.getCanView())) {
			                    return true;
			                }
			                break;

			            default:
			                break;
			        }
			    }

			    return false;
			}


			// ====================================================
			// CHECK CATEGORY-SPECIFIC PERMISSION
			// Supports CREATE, INSPECT, VERIFY, VALIDATE and VIEW.
			// ====================================================

			private boolean hasCategoryPermission(
			        List<RfiMenuPermissionProjection> permissions,
			        String expectedCategory,
			        String permission) {

			    if (permissions == null
			            || expectedCategory == null
			            || permission == null) {
			        return false;
			    }

			    String targetCategory =
			            normalizeCategory(expectedCategory);

			    String targetPermission =
			            permission.trim().toUpperCase(Locale.ROOT);

			    for (RfiMenuPermissionProjection p : permissions) {

			        if (p == null || p.getPermissionType() == null) {
			            continue;
			        }

			        String actualCategory =
			                normalizeCategory(p.getPermissionType());

			        if (!actualCategory.equals(targetCategory)) {
			            continue;
			        }

			        switch (targetPermission) {

			            case "CREATE":
			                if (Boolean.TRUE.equals(p.getCanCreate())) {
			                    return true;
			                }
			                break;

			            case "INSPECT":
			                if (Boolean.TRUE.equals(p.getCanInspect())) {
			                    return true;
			                }
			                break;

			            case "VERIFY":
			                if (Boolean.TRUE.equals(p.getCanVerify())) {
			                    return true;
			                }
			                break;

			            case "VALIDATE":
			                if (Boolean.TRUE.equals(p.getCanValidate())) {
			                    return true;
			                }
			                break;

			            case "VIEW":
			                if (Boolean.TRUE.equals(p.getCanView())) {
			                    return true;
			                }
			                break;

			            default:
			                break;
			        }
			    }

			    return false;
			}


			// ====================================================
			// NORMALIZE CATEGORY
			// ====================================================

			private String normalizeCategory(String category) {

			    if (category == null) {
			        return "";
			    }

			    String normalized =
			            category.trim().toUpperCase(Locale.ROOT);

			    switch (normalized) {

			        case "QUALITY":
			        case "QUALITY/SAFETY":
			        case "QUALITY_SAFETY":
			        case "QUALITY-OR-SAFETY":
			        case "QUALITY_OR_SAFETY":
			            return "QUALITY_OR_SAFETY";

			        case "MATERIAL":
			            return "MATERIAL";

			        case "WORK":
			            return "WORK";

			        default:
			            return normalized;
			    }
			}



@Transactional(readOnly = true)
public RfiHomeAccessDto getRfiHomeAccess(
        String userRole,
        String userType,
        String userId) {

    RfiHomeAccessDto access = new RfiHomeAccessDto();

    // ====================================================
    // 1. ROLE CHECKS
    // ====================================================

    boolean isAdmin =
            "IT Admin".equalsIgnoreCase(userRole)
            || "Super User".equalsIgnoreCase(userRole);

    boolean isDataAdmin =
            "Data Admin".equalsIgnoreCase(userRole);

    boolean isHodOrDyHod =
            "HOD".equalsIgnoreCase(userType)
            || "DyHOD".equalsIgnoreCase(userType);

    // ====================================================
    // 2. FETCH USER PERMISSIONS
    // ====================================================

    List<RfiMenuPermissionProjection> permissions =
            (userId == null || userId.isBlank())
                    ? Collections.emptyList()
                    : rfiRepository.findRfiMenuPermissions(userId);

    if (permissions == null) {
        permissions = Collections.emptyList();
    }

    // ====================================================
    // 3. PERMISSION CHECKS
    // ====================================================

    boolean canVerify =
            hasAnyPermission(permissions, "VERIFY");

    boolean canValidate =
            hasAnyPermission(permissions, "VALIDATE");

    // Engineer = VERIFY permission in any RFI category.
    boolean isEngineer = canVerify;

    // ====================================================
    // 4. VALIDATION PAGE ACCESS
    // ====================================================

    boolean hasValidationPageAccess =
            isAdmin
            || canValidate
            || (!isDataAdmin && !isHodOrDyHod && canVerify);

    // ====================================================
    // 5. SET USER ACCESS
    // ====================================================

    access.setEngineer(isEngineer);

    access.setHasValidationPageAccess(
            hasValidationPageAccess
    );

    // ====================================================
    // 6. HOME PAGE CARD VISIBILITY
    // ====================================================

    Map<String, Boolean> cardAccess = new LinkedHashMap<>();

    if (isHodOrDyHod) {

        // HOD / DyHOD: Show only these cards.

        cardAccess.put("RFI_CREATED", true);
        cardAccess.put("RFI_REOPENED", true);

        cardAccess.put("RFI_SCHEDULED", false);
        cardAccess.put("RFI_RESCHEDULED", false);

        cardAccess.put("RFI_SUBMITTED", true);

        cardAccess.put(
                "VALIDATION_PENDING",
                hasValidationPageAccess
        );

        cardAccess.put("RFI_APPROVED", true);
        cardAccess.put("RFI_REJECTED", true);
        cardAccess.put("RFI_CLOSED", true);

    } else {

        // Normal users, including Data Admin role.

        cardAccess.put("RFI_CREATED", true);
        cardAccess.put("RFI_REOPENED", true);

        // Scheduled / Rescheduled are hidden for
        // Verifiers and Validators.

        boolean hideScheduleCards =
                !isAdmin && (isHodOrDyHod || canValidate || isEngineer);

        boolean showScheduleCards = !hideScheduleCards;

        cardAccess.put(
                "RFI_SCHEDULED",
                showScheduleCards
        );

        cardAccess.put(
                "RFI_RESCHEDULED",
                showScheduleCards
        );

        cardAccess.put("RFI_SUBMITTED", true);

		cardAccess.put("VALIDATION_PENDING", true);

        cardAccess.put("RFI_APPROVED", true);
        cardAccess.put("RFI_REJECTED", true);
        cardAccess.put("RFI_CLOSED", true);
    }

    // ====================================================
    // 7. RETURN HOME PAGE ACCESS
    // ====================================================

    access.setCardAccess(cardAccess);

    return access;
}





			@Override
			public boolean canCreateRfi(String userId, String rfiCategory) {

			    if (userId == null || userId.isBlank()
			            || rfiCategory == null || rfiCategory.isBlank()) {
			        return false;
			    }

			    String category = rfiCategory.trim().toUpperCase();

			    if (!category.equals("MATERIAL")
			            && !category.equals("WORK")
			            && !category.equals("QUALITY_OR_SAFETY")) {
			        return false;
			    }


			    return rfiRepository.hasCreatePermissionForCategory(
			            userId.trim(),
			            category
			    );
			}



			@Override
			@Transactional(readOnly = true)
			public boolean isCategoryViewOnly(
			        String userId,
			        String rfiCategory) {

			    if (userId == null || userId.isBlank()
			            || rfiCategory == null || rfiCategory.isBlank()) {
			        return false;
			    }

			    String permissionType;

			    switch (rfiCategory.trim().toUpperCase(Locale.ROOT)) {
			        case "WORK":
			            permissionType = "WORK";
			            break;

			        case "MATERIAL":
			            permissionType = "MATERIAL";
			            break;

			        case "QUALITY_OR_SAFETY":
			        case "QUALITY/SAFETY":
			        case "QUALITY":
			        case "QUALITY_SAFETY":
			            permissionType = "QUALITY_OR_SAFETY";
			            break;

			        default:
			            return false;
			    }

			    Boolean viewOnly =
			            rfiRepository.isCategoryViewOnlyPermission(
			                    userId,
			                    permissionType
			            );

			    return Boolean.TRUE.equals(viewOnly);
			}





// Create RFI forms project & contract methods

			private boolean isAdmin(String userRole) {
			    return userRole != null
			            && ("IT Admin".equalsIgnoreCase(userRole.trim())
			            || "Super User".equalsIgnoreCase(userRole.trim()));
			}

			private boolean isDataAdmin(String userRole, String userType) {
			    return (userRole != null
			                && "Data Admin".equalsIgnoreCase(userRole.trim()))
			            || (userType != null
			                && ("HOD".equalsIgnoreCase(userType.trim())
			                || "DyHOD".equalsIgnoreCase(userType.trim())));
			}

			private String normalizeCategoryFilter(String category) {
			    if (category == null || category.isBlank()) {
			        throw new IllegalArgumentException(
			                "RFI category is required."
			        );
			    }

			    String normalized = category.trim()
			            .toUpperCase(Locale.ROOT)
			            .replace('-', '_')
			            .replace(' ', '_');

			    return switch (normalized) {
			        case "WORK" -> "WORK";
			        case "MATERIAL" -> "MATERIAL";
			        case "QUALITY_OR_SAFETY",
			             "QUALITY/SAFETY",
			             "QUALITY",
			             "QUALITY_SAFETY" -> "QUALITY_OR_SAFETY";
			        default -> throw new IllegalArgumentException(
			                "Unsupported RFI category: " + category
			        );
			    };
			}



			@Override
			@Transactional(readOnly = true)
			public List<ProjectFilterDto> getProjects(
			        String userId,
			        String userRole,
			        String userType,
			        String category) {

			    if (userId == null || userId.isBlank()) {
			        throw new IllegalArgumentException("User ID is required.");
			    }

			    String normalizedCategory = normalizeCategoryFilter(category);
			    boolean admin = isAdmin(userRole);

			    boolean viewOnly = !admin
			            && isCategoryViewOnly(userId, normalizedCategory);

			    return contractRepository.findFilteredProjects(
			            userId.trim(),
			            normalizedCategory,
			            admin,
			            viewOnly
			    ).stream()
			     .map(row -> new ProjectFilterDto(
			             String.valueOf(row[0]),
			             String.valueOf(row[1])
			     ))
			     .toList();
			}


			@Override
			@Transactional(readOnly = true)
			public List<ContractFilterDto> getContracts(
			        String userId,
			        String userRole,
			        String userType,
			        String category,
			        String projectId) {

			    if (userId == null || userId.isBlank()) {
			        throw new IllegalArgumentException("User ID is required.");
			    }

			    if (projectId == null || projectId.isBlank()) {
			        throw new IllegalArgumentException("Project ID is required.");
			    }

			    String normalizedCategory = normalizeCategoryFilter(category);
			    String normalizedUserId = userId.trim();
			    String normalizedProjectId = projectId.trim();

			    boolean admin = isAdmin(userRole);

			    // Derive access from the authenticated user's saved permissions.
			    boolean viewOnly = !admin
			            && isCategoryViewOnly(
			                    normalizedUserId,
			                    normalizedCategory
			            );

			    return contractRepository.findFilteredContracts(
			                    normalizedUserId,
			                    normalizedCategory,
			                    admin,
			                    viewOnly,
			                    normalizedProjectId
			            )
			            .stream()
			            .map(row -> new ContractFilterDto(
			                    String.valueOf(row[0]),
			                    String.valueOf(row[1])
			            ))
			            .toList();
			}






			private void triggerQualityTests(RFI saved) {
			    try {
			        if (saved == null || saved.getId() == null) {
			            return;
			        }
			        String locationDetails = java.util.stream.Stream.of(
			                        saved.getStructureType(), saved.getStructure(), saved.getComponent(),
			                        saved.getElement(),
			                        saved.getChainageFrom() != null
			                                ? saved.getChainageFrom()
			                                        + (saved.getChainageTo() != null ? " - " + saved.getChainageTo() : "")
			                                : null,
			                        saved.getLayer())
			                .filter(v -> v != null && !v.isBlank())
			                .collect(Collectors.joining(" / "));

			        testGenerationEngineService.generateForRfi(
			                com.er.erbackend.DTO.RfiTestRequest.builder()
			                        .rfiId(saved.getId())
			                        .rfiNo(saved.getRfi_Id())
			                        .rfiDate(saved.getDateOfSubmission())
			                        .projectId(saved.getProjectId())
			                        .contractId(saved.getContractId())
			                        .activity(saved.getActivity())
			                        .structureType(saved.getStructureType())
			                        .component(saved.getComponent())
			                        .element(saved.getElement())
			                        .locationDetails(locationDetails)
			                        .description(saved.getRfiDescription())
			                        .engineerName(saved.getAssignedPersonClient())
			                        .contractorName(saved.getNameOfRepresentative())
			                        .build());
			    } catch (Exception ex) {
			        System.err.println("Quality test generation failed for RFI "
			                + (saved != null ? saved.getRfi_Id() : null) + ": " + ex.getMessage());
			    }
			}


	@Override
	@Transactional
	public RFI createRFI(RFI_DTO dto, String userName, String userId, String emailId) {

		String contractShortName = dto.getContract();

		String contractId = dto.getContractId();

		String rfiId;
		if (contractId == null) {
			throw new RuntimeException("No contract ID found for short name: " + contractShortName);
		}

		long totalCount = rfiRepository.count() + 1;
		String rfiNumber = String.format("RFI%04d", totalCount);
		String revision = "R0";

		TaskCodeRequestDto taskReqDto = new TaskCodeRequestDto();
		taskReqDto.setContractId(dto.getContractId());
		taskReqDto.setStructureType(dto.getStructureType());
		taskReqDto.setStructure(dto.getStructure());
		taskReqDto.setComponent(dto.getComponent());

		Optional<String> taskCode = p6ActivityRepository.getTaskCodeforSelectedDetails(taskReqDto);
		if (taskCode.isPresent()) {
			rfiId = String.format("%s_%s_%s", taskCode.get(), rfiNumber, revision);
		} else {
			rfiId = String.format("%s_%s_%s_%s", contractId, dto.getActivity(), rfiNumber, revision);
		}

		Optional<String> dyHod = contractRepository.findDyHodUserIdByContractId(contractId);
		 String dyHodUserId = dyHod.get();


		RFI rfi = new RFI();
		rfi.setRfi_Id(rfiId);
		rfi.setContract(dto.getContract());
		rfi.setContractId(dto.getContractId());
		rfi.setProject(dto.getProject());
		rfi.setWork(dto.getWork());
		rfi.setStructureType(dto.getStructureType());
		rfi.setStructure(dto.getStructure());
		rfi.setComponent(dto.getComponent());
		rfi.setDyHodUserId(dyHodUserId);
		rfi.setElement(
		        dto.getElement() != null
		                ? String.join(",", dto.getElement())
		                : null);

		rfi.setActivity(
		        dto.getActivity() != null
		                ? String.join(",", dto.getActivity())
		                : null);

		rfi.setP6ActivityId(
		        dto.getP6ActivityIdFk() != null
		                ? String.join(",", dto.getP6ActivityIdFk())
		                : null);

		rfi.setRfiDescription(
		        dto.getRfiDescription() != null
		                ? String.join(",", dto.getRfiDescription())
		                : null);


		rfi.setPmisCalcFk(
		        dto.getPmisCalcFk() != null
		                ? String.join(",", dto.getPmisCalcFk())
		                : null);

		rfi.setAction(dto.getAction());
		rfi.setTypeOfRFI(dto.getTypeOfRFI());
		rfi.setNameOfRepresentative(dto.getNameOfRepresentative());
		rfi.setUserIdOfRepresentative(dto.getUserIdOfRepresentative());


		if (dto.getEnclosures() != null && !dto.getEnclosures().isEmpty()) {
			rfi.setEnclosures(String.join(",", dto.getEnclosures()));
		} else {
			rfi.setEnclosures("");
		}
		rfi.setLocation(dto.getLocation());

		rfi.setDescription(dto.getDescription());
		rfi.setTimeOfInspection(dto.getTimeOfInspection());
		rfi.setDateOfSubmission(dto.getDateOfSubmission() != null ? dto.getDateOfSubmission() : LocalDate.now());
		rfi.setDateOfInspection(dto.getDateOfInspection());
		rfi.setCreatedBy(userName);
		rfi.setCreatedByUserId(userId);
		rfi.setEmailUser(emailId);
		rfi.setDyHodUserId(dto.getDyHodUserId());
		rfi.setAssignedPersonClient(dto.getContractor());
		rfi.setStatus(EnumRfiStatus.CREATED);



		AssignExecutiveLog latestExecutive = assignExecutiveRepository
		        .findTopByContractIdAndStructureTypeAndStructureOrderByAssignedAtDesc(
		                contractId,
		                dto.getStructureType(),
		                dto.getStructure());

		if (latestExecutive != null) {
		    rfi.setAssignedPersonClient(latestExecutive.getAssignedPersonClient());
		    rfi.setClientDepartment(latestExecutive.getAssignedPersonDepartment());
		    rfi.setAssignedPersonUserId(latestExecutive.getAssignedPersonUserId());
		}



//		AssignExecutiveLog latestExecutive = assignExecutiveRepository
//				.findTopByContractIdAndStructureTypeAndStructureOrderByAssignedAtDesc(contractId,
//						dto.getStructureType(), dto.getStructure());
//
//		if (latestExecutive != null) {
//			rfi.setAssignedPersonClient(latestExecutive.getAssignedPersonClient());
//			rfi.setClientDepartment(latestExecutive.getAssignedPersonDepartment());
//			rfi.setAssignedPersonUserId(latestExecutive.getAssignedPersonUserId());
//		} else {
//
//		    // Fetch default users PMIS_DA_003 & PMIS_RU_001
//		    List<User> defaultUsers = loginRepo.findByUserIdIn(
//		            Arrays.asList("PMIS_DA_003", "PMIS_RU_001")
//		    );
//
//		    if (defaultUsers != null && !defaultUsers.isEmpty()) {
//
//		        // Collect usernames
//		        String assignedNames = defaultUsers.stream()
//		                .map(User::getUserName)
//		                .collect(Collectors.joining(","));
//
//		        // Collect departments (comma-separated)
//		        String assignedDepartments = defaultUsers.stream()
//		                .map(User::getDepartmentFk)
//		                .collect(Collectors.joining(","));
//
//		        // Collect user IDs
//		        String assignedUserIds = defaultUsers.stream()
//		                .map(User::getUserId)
//		                .collect(Collectors.joining(","));
//
//		        rfi.setAssignedPersonClient(assignedNames);
//		        rfi.setClientDepartment(assignedDepartments);
//		        rfi.setAssignedPersonUserId(assignedUserIds);
//
//		    } else {
//		        rfi.setAssignedPersonClient(null);
//		        rfi.setClientDepartment(null);
//		        rfi.setAssignedPersonUserId(null);
//		    }
//		}


		RFI savedRfi = rfiRepository.save(rfi);
		return savedRfi;
	}

	@Override
	public List<ContractDropdownDTO> getAllowedContractsForUser(String userId, String ContractorId) {
		User user = loginRepo.findById(userId).orElse(null);

		if (user == null)
			return Collections.emptyList();

		if ("IT Admin".equalsIgnoreCase(user.getUserRoleNameFk())) {
			return contractRepository.findAllContractShortNames();
		}

		return contractRepository.findAllowedContractShortNames(userId, ContractorId);
	}



	@Override
	public List<ContractInfoProjection> getContractShortNamesByWorkId(String projectId) {
		return contractRepository.findContractInfoByProjectId(projectId);
	}

	@Override
	public List<String> getStructureTypeByContractId(String contractId) {

		return structureRepository.findStructureTypeByContractId(contractId);
	}

	@Override
	public List<StructureFilterDto> getStructureByStructureTypeContractId(String structureType, String cpntractId) {
		return structureRepository.findStructureByStructureTypeAndContractId(structureType, cpntractId);
	}

	@Override
	public List<String> getComponentByStructureStructureTypeContractId(String structureType, String cpntractId,
			String structure) {
		return p6ActivityRepository.findComponentByStructureTypeAndContractIdAndStructure(structureType, cpntractId,
				structure);
	}

	@Override
	public List<String> getElementByStructureStructureTypeComponent(String contractId, String structureType,
			String structure, String component) {
		return p6ActivityRepository.findElementByStructureTypeAndStructureAndComponent(contractId, structureType,
				structure, component);
	}

	@Override
	public List<PmisP6ActivityDTO> getActivityNamesByStructureStructureTypeComponentComponentId(String structureType,
			String structure, String component, List<String> componentIds) {
		return p6ActivityRepository.findActivityNamesByStructureTypeAndStructureAndComponentAndCompId(structureType,
				structure, component, componentIds);
	}

	@Override
	public List<RfiDescriptionDTO> getRfiDescriptionsByActivity(List<String> activity) {
		List<RfiDescription> descriptions = rfiDescriptionRepository.findByActivity(activity);

	    return descriptions.stream()
	            .map(desc -> new RfiDescriptionDTO(desc.getId(), desc.getRfiDescription(), desc.getPmisCalc(),
	                    Arrays.stream(desc.getEnclosures().split(",")).map(String::trim).collect(Collectors.toList())))
	            .collect(Collectors.toList());
	}

	@Override
	public List<RfiDescriptionDTO> getRfiTypeDescriptionsByActivity(
	        List<String> activity,
	        String rfiType,
	        Long materialId) {

	    List<RfiDescription> descriptions;

	    if ("MATERIAL".equalsIgnoreCase(rfiType)) {

	        // Material RFI: fetch descriptions by selected material ID
	        if (materialId == null) {
	            return Collections.emptyList();
	        }

	        descriptions =
	                rfiDescriptionRepository.findByMaterialIdAndRfiType(
	                        materialId,
	                        rfiType
	                );

	    } else {

	        // Other RFI categories: retain activity-based filtering
	        if (activity == null || activity.isEmpty()) {
	            return Collections.emptyList();
	        }

	        descriptions =
	                rfiDescriptionRepository.findByActivityAndRfiType(
	                        activity,
	                        rfiType
	                );
	    }

	    return descriptions.stream()
	            .map(desc -> new RfiDescriptionDTO(
	                    desc.getId(),
	                    desc.getRfiDescription(),
	                    desc.getPmisCalc(),
	                    desc.getEnclosures() == null
	                            || desc.getEnclosures().isBlank()
	                            ? Collections.emptyList()
	                            : Arrays.stream(desc.getEnclosures().split(","))
	                                    .map(String::trim)
	                                    .collect(Collectors.toList())
	            ))
	            .collect(Collectors.toList());
	}


	@Override
	public List<Map<String, Object>> getContractors(String userId) {
		System.out.println("Fetching contractors for manager userId: " + userId);
		List<Map<String, Object>> result = loginRepo.findContractorsByReporting(userId);
		System.out.println("Result size: " + result.size());
		return result;
	}

	@Override
	public List<Map<String, Object>> getRegularUsers(String userId) {
		System.out.println("Fetching regular users (representatives) for manager userId: " + userId);
		return loginRepo.findRegularContractorReps(); // Use the new query method
	}

	@Override
	public List<String> getContractorUserNamesWithReportingId(String loggedInUserName) {

		List<String> loggedInUsers = loginRepo.findUserNamesByUserName(loggedInUserName);
		if (loggedInUsers == null || loggedInUsers.isEmpty()) {
			return Collections.emptyList();
		}
		boolean isContractor = loginRepo.findByUserId(loggedInUserName).stream()
				.anyMatch(u -> "Contractor".equalsIgnoreCase(u.getUserRoleNameFk()));

		if (!isContractor) {
			return Collections.emptyList();
		}
		return loginRepo.findAllContractorUserNamesWithReportingId();
	}



	@Override
	public String updateRfi(Long id, RFI_DTO rfiDto) {
		Optional<RFI> optionalRfi = rfiRepository.findById(id);

		if (optionalRfi.isPresent()) {
			RFI existingRfi = optionalRfi.get();

			existingRfi.setProject(rfiDto.getProject());
			existingRfi.setWork(rfiDto.getWork());
			existingRfi.setContract(rfiDto.getContract());
			existingRfi.setStructureType(rfiDto.getStructureType());
			existingRfi.setStructure(rfiDto.getStructure());
			existingRfi.setComponent(rfiDto.getComponent());
			existingRfi.setElement(
			        rfiDto.getElement() != null
			                ? String.join(",", rfiDto.getElement())
			                : null);

			existingRfi.setActivity(
			        rfiDto.getActivity() != null
			                ? String.join(",", rfiDto.getActivity())
			                : null);

			existingRfi.setRfiDescription(
			        rfiDto.getRfiDescription() != null
			                ? String.join(",", rfiDto.getRfiDescription())
			                : null);

			existingRfi.setP6ActivityId(
			        rfiDto.getP6ActivityIdFk() != null
			                ? rfiDto.getP6ActivityIdFk().stream()
			                        .map(String::valueOf)
			                        .collect(Collectors.joining(","))
			                : null);

			existingRfi.setPmisCalcFk(
			        rfiDto.getPmisCalcFk() != null
			                ? String.join(",", rfiDto.getPmisCalcFk())
			                : null);
			existingRfi.setAction(rfiDto.getAction());
			existingRfi.setTypeOfRFI(rfiDto.getTypeOfRFI());
			existingRfi.setNameOfRepresentative(rfiDto.getNameOfRepresentative());
			existingRfi.setTimeOfInspection(rfiDto.getTimeOfInspection());
			existingRfi.setDateOfSubmission(rfiDto.getDateOfSubmission());
			existingRfi.setDateOfInspection(rfiDto.getDateOfInspection());
			existingRfi.setEnclosuresList(rfiDto.getEnclosures());
			existingRfi.setLocation(rfiDto.getLocation());
			existingRfi.setDescription(rfiDto.getDescription());

			// ✅ Set status based on action
			String action = rfiDto.getAction();
			if ("Reschedule".equalsIgnoreCase(action)) {
				existingRfi.setStatus(EnumRfiStatus.RESCHEDULED);
			} else if ("Reassign".equalsIgnoreCase(action)) {
				existingRfi.setStatus(EnumRfiStatus.REASSIGNED);
			} else {
				existingRfi.setStatus(EnumRfiStatus.UPDATED);
			}

			String updatedRfiId = incrementRevision(existingRfi.getRfi_Id());
			existingRfi.setRfi_Id(updatedRfiId);

			rfiRepository.save(existingRfi);

			return "✅ RFI updated successfully.";
		} else {
			throw new ResponseStatusException(HttpStatus.NOT_FOUND, "❌ RFI not found with ID: " + id);
		}
	}

//	private String incrementRevision(String rfiId) {
//		if (rfiId == null || !rfiId.contains("_R")) {
//			return rfiId;
//		}
//
//		String[] parts = rfiId.split("_");
//		String lastPart = parts[parts.length - 1];
//
//		if (lastPart.startsWith("R")) {
//			try {
//				int revision = Integer.parseInt(lastPart.substring(1));
//				parts[parts.length - 1] = "R" + (revision + 1);
//			} catch (NumberFormatException e) {
//				parts[parts.length - 1] = "R1";
//			}
//		} else {
//			parts[parts.length - 1] = "R1";
//		}
//
//		return String.join("_", parts);
//	}

	@Override
	public boolean assignPersonToClient(
	        AssignPersonDTO obj, String assignedByUserName) {

	    Optional<RFI> optional =
	            rfiRepository.findByRfiId(obj.getRfi_Id());

	    if (optional.isPresent()) {

	        RFI rfi = optional.get();

	        String assignedPersonClient = obj.getAssignedPersonClient();
	        String clientDepartment = obj.getClientDepartment();
	        String clientUserId = obj.getClientUserId();

	        if (clientDepartment == null || clientDepartment.isEmpty()) {

	            Optional<User> userOptional =
	                    loginRepo.findByUserName(assignedPersonClient);

	            if (userOptional.isPresent()) {
	                clientDepartment =
	                        userOptional.get().getDepartmentFk();
	            }
	        }

	        rfi.setAssignedPersonClient(assignedPersonClient);
	        rfi.setClientDepartment(clientDepartment);
	        rfi.setAssignedPersonUserId(clientUserId);

	        rfiRepository.save(rfi);

	        // ====================================================
	        // NOTIFY ASSIGNED CLIENT PERSON ONLY
	        // ====================================================
	        try {
	            if (clientUserId != null && !clientUserId.isBlank()) {

	                String rfiNumber = String.valueOf(rfi.getRfi_Id());

	                String assignerName =
	                        assignedByUserName != null
	                                && !assignedByUserName.isBlank()
	                        ? assignedByUserName
	                        : "An authorized user";

	                String title = "RFI Assigned to You";

	                String body = "RFI " + rfiNumber
	                        + " has been assigned to you by "
	                        + assignerName + ".";

	                String notificationType = "RFI_CLIENT_ASSIGNED";
	                String redirectUrl = "/rfi/inspection/" + rfi.getId();

	                Map<String, String> notificationData = new HashMap<>();
	                notificationData.put("type", notificationType);
	                notificationData.put(
	                        "referenceId", String.valueOf(rfi.getId()));
	                notificationData.put("referenceType", "RFI");
	                notificationData.put("redirectUrl", redirectUrl);
	                notificationData.put("rfiNumber", rfiNumber);
	                notificationData.put("assignedByUserName", assignerName);

	                notificationService.notifyUsers(
	                        Collections.singleton(clientUserId),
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
	            System.err.println(
	                    "Failed to send client assignment notification for RFI "
	                            + rfi.getRfi_Id() + ": " + ex.getMessage());
	        }

	        return true;
	    }

	    return false;
	}





			@Override
			@Transactional(readOnly = true)
			public RfiInspectionDetailsDTO getRfiInspectionDetails(Long id) {

			    List<RfiDTO> rfiResults =
			            rfiRepository.findRfiDetailsNative(id);

			    if (rfiResults == null || rfiResults.isEmpty()) {
			        return null;
			    }

			    RfiDTO rfi = rfiResults.get(0);

			    List<DescriptionEnclosureDTO> enclosures =
			            rfiDescriptionRepository.findDescriptionEnclosures(id);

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

			    List<RfiAttachmentDTO> attachments =
			            rfiAttachmentRepository.findAttachments(id);

			    if (attachments != null && !attachments.isEmpty()) {

			        for (RfiAttachmentDTO attachment : attachments) {

			            attachment.setAttachmentFileName(
			                    Paths.get(
			                            attachmentsUploadDir,
			                            attachment.getAttachmentFileName()
			                    ).toString()
			            );
			        }
			    }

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

			 // Load completed validation history.
			    List<Object[]> validationRecords =
			            rfiValidationRepository
			                    .findCompletedValidationHistoryForInspection(id);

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
			                                    id
			                            )
			                            : new ArrayList<>();

			            // Fetch supporting files for this validation row.
			            List<ValidationFileProjection> files =
			                    historyValidationId != null
			                            ? rfiValidationRepository.findValidationFiles(
			                                    historyValidationId,
			                                    id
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


			    return new RfiInspectionDetailsDTO(
			            rfi,
			            enclosures,
			            measurements,
			            measurementBoqDetails,
			            attachments,
			            materialDetails,
			            workDetails,
			            validationList
			    );

			}




























// ===================== FILTERED RFI LIST =====================

	@Override
	public List<RfiListDTO> getFilteredRFIs(
	        RfiFilterRequestDto request,
	        String accessType,
	        String userId,
	        List<String> contracts) {


		/*
		 * ========================== RFI ID ==========================
		 */
		Long rfiId = request.getRfiId() != null && request.getRfiId() > 0 ? request.getRfiId() : null;



	    /*
	     * ==========================
	     * PROJECT
	     * ==========================
	     */
	    String projectId =
	            request.getProjectId() != null
	                    && !request.getProjectId().trim().isEmpty()
	                    ? request.getProjectId().trim()
	                    : null;

	    /*
	     * ==========================
	     * CONTRACT
	     * ==========================
	     */
	    String contractId =
	            request.getContractId() != null
	                    && !request.getContractId().trim().isEmpty()
	                    ? request.getContractId().trim()
	                    : null;

	    /*
	     * ==========================
	     * STRUCTURE TYPE
	     * ==========================
	     */
	    String structureType =
	            request.getStructureType() != null
	                    && !request.getStructureType().trim().isEmpty()
	                    ? request.getStructureType().trim()
	                    : null;

	    /*
	     * ==========================
	     * MATERIAL
	     *
	     * r.material is VARCHAR
	     * and stores comma-separated IDs.
	     *
	     * Example:
	     * 1,2,5
	     * ==========================
	     */
	    String materialId =
	            request.getMaterialId() != null
	                    && !request.getMaterialId().trim().isEmpty()
	                    ? request.getMaterialId().trim()
	                    : null;

	    /*
	     * ==========================
	     * STRUCTURE ID
	     *
	     * rfi_data.structure_id
	     * is INTEGER
	     * ==========================
	     */
	    Integer structureId =
	            request.getStructureId();

	    /* Test name id (quality_test_master.id) */
	    Long testId =
	            request.getTestId();

	    /*
	     * ==========================
	     * RFI CATEGORY
	     *
	     * Example:
	     * MATERIAL
	     * WORK
	     * QUALITY_OR_SAFETY
	     * ==========================
	     */
	    String rfiCategory =
	            request.getRfiCategory() != null
	                    ? request.getRfiCategory().name()
	                    : null;

	    /*
	     * ==========================
	     * QUALITY / SAFETY ID
	     *
	     * This is the ID from
	     * rfi_description table.
	     *
	     * rfi_data.rfi_description
	     * stores comma-separated IDs.
	     *
	     * Example:
	     * 1,2,5
	     *
	     * If user selects Quality:
	     * qualityOrSafetyId = 1
	     *
	     * ==========================
	     */
	    Integer qualityOrSafetyId =
	            request.getQualityOrSafetyId();

	    /*
	     * ==========================
	     * FILTER STATUS
	     *
	     * Repository expects
	     * comma-separated String.
	     *
	     * Example:
	     *
	     * APPROVED
	     *
	     * APPROVED,REJECTED
	     * ==========================
	     */
	    String filterStatus = null;

	    if (request.getFilterStatus() != null
	            && !request.getFilterStatus().isEmpty()) {

	        filterStatus = request.getFilterStatus()
	                .stream()
	                .filter(Objects::nonNull)
	                .map(String::trim)
	                .filter(value -> !value.isEmpty())
	                .collect(Collectors.joining(","));
	    }

	    /*
	     * ==========================
	     * CONTRACTOR CONTRACTS
	     * ==========================
	     */
	    if (contracts == null) {
	        contracts = Collections.emptyList();
	    }

	    /*
	     * ==========================
	     * DEBUG
	     * ==========================
	     */
	    System.out.println(
	            "========== FILTERED RFI REQUEST =========="
	    );

	    System.out.println(
	            "Access Type        : " + accessType
	    );

	    System.out.println(
	            "User ID            : " + userId
	    );

	    System.out.println(
	            "Contracts          : " + contracts
	    );

	    System.out.println(
	            "Project ID         : " + projectId
	    );

	    System.out.println(
	            "Contract ID        : " + contractId
	    );

	    System.out.println(
	            "Structure ID       : " + structureId
	    );

	    System.out.println(
	            "Structure Type     : " + structureType
	    );

	    System.out.println(
	            "Test ID            : " + testId
	    );

	    System.out.println(
	            "Material ID        : " + materialId
	    );

	    System.out.println(
	            "RFI Category       : " + rfiCategory
	    );

	    System.out.println(
	            "Quality/Safety ID  : " + qualityOrSafetyId
	    );

	    System.out.println(
	            "Filter Status      : " + filterStatus
	    );

	    System.out.println(
	            "=========================================="
	    );

	    /*
	     * ==========================
	     * REPOSITORY
	     * ==========================
	     */
	    return rfiRepository.findFilteredRfis(
	            accessType,
	            userId,
	            contracts,
	            projectId,
	            contractId,
	            structureId,
	            structureType,
	            testId,
	            materialId,
	            rfiCategory,
	            qualityOrSafetyId,
	            filterStatus,
	            rfiId
	    );
	}











	@Override
	public List<RfiListDTO> getRFIsByCreatedBy(String userId) {
		return rfiRepository.findByCreatedBy(userId);
	}


	@Override
	public List<Map<String, Object>> getAllRepresentativesReportingToContractor() {
		return loginRepo.getAllRepresentativesReportingToContractor();
	}





	@Override
	public int countByTotalRfiCreated() {
		return rfiRepository.countOfAllRfiCreatedSoFar();
	}


	@Override
	public int countByDyHod(String userId) {
		return rfiRepository.countByDyHodUserId(userId);

	}

	@Override
	public int rfiCountContractor(List<String> contracts) {
		return rfiRepository.rfiCountContractor(contracts);

	}

	@Override
	public int countByAssignedTo(String userId) {
		return rfiRepository.countByAssignedPersonUserId(userId);

	}
	@Override
	public int countByCreatedBy(String createdBy) {
		return rfiRepository.countByCreatedBy(createdBy);
	}

	@Override
	public int countByRegularUser(String userId) {

	    List<String> statuses = Arrays.stream(EnumRfiStatus.values())
	            .map(EnumRfiStatus::name)
	            .toList();

	    return (int) rfiRepository.countByStatusesByRegularUser(
	            statuses,
	            userId);
	}


// New Mtd to get inspection count

	@Override
	public long countFilteredInspections(
	        String accessType,
	        String userId,
	        List<String> contracts) {

	    List<String> allowedContracts =
	            (contracts == null || contracts.isEmpty())
	                    ? Collections.singletonList("__NO_MATCH__")
	                    : contracts;

	    return rfiRepository.countFilteredInspections(
	            accessType,
	            userId,
	            allowedContracts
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
public String closeRfi(long rfiId) {
    // Backward-compatible entry point.
    return closeRfi(rfiId, null);
}

@Transactional
public String closeRfi(long rfiId, String userId) {
    Optional<RFI> rfiOpt = rfiRepository.findById(rfiId);

    if (rfiOpt.isEmpty()) {
        return "RFI not found";
    }

    RFI rfi = rfiOpt.get();

    if (Boolean.TRUE.equals(rfi.getIsUnderEnggRectification())) {
        return "This RFI is currently under Engineer Rectification. Please send it for validation before proceeding with closure.";
    }

    EnumRfiStatus currentStatus = rfi.getStatus();

    if (currentStatus == EnumRfiStatus.INSPECTION_DONE) {
        return "RFI is already closed!";
    }

    if (currentStatus == EnumRfiStatus.VALIDATION_PENDING) {
        return "RFI is under validation process";
    }

    if (currentStatus != EnumRfiStatus.INSPECTED_BY_AE) {
        return "Engineer inspection is pending";
    }

    // ====================================================
    // 1. CLOSE RFI FIRST
    // ====================================================
    rfi.setStatus(EnumRfiStatus.INSPECTION_DONE);
    rfi.setIsUnderEnggRectification(false);
    rfi.setIsReopened(false);
    rfiRepository.saveAndFlush(rfi);

    // ====================================================
    // 2. ADD P6 ACTIVITY PROGRESS
    // ====================================================
    if (rfi.getRfiCategory() == RfiCategory.WORK) {
        try {
            String progressCreatedBy =
                    (userId != null && !userId.isBlank())
                            ? userId.trim()
                            : rfi.getCreatedByUserId();

            List<Long> activityIds = inspectionRepository
                    .addP6ActivityProgress(rfi.getId(), progressCreatedBy);

            System.out.println(
                    "P6 progress activity IDs for RFI "
                            + rfi.getRfi_Id() + ": " + activityIds
            );

            if (activityIds != null && !activityIds.isEmpty()) {
                try {
                    int updatedCount = inspectionRepository
                            .updateP6ActivityCompletedFromProgress(activityIds);

                    System.out.println(
                            "P6 activities completed updated: " + updatedCount
                    );
                } catch (Exception ex) {
                    System.err.println(
                            "P6 completed quantity update failed for RFI "
                                    + rfi.getRfi_Id() + ": " + ex.getMessage()
                    );
                    ex.printStackTrace();
                }
            } else {
                System.out.println(
                        "No P6 activity IDs returned for RFI "
                                + rfi.getRfi_Id()
                );
            }
        } catch (Exception ex) {
            System.err.println(
                    "P6 activity progress failed for RFI "
                            + rfi.getRfi_Id() + ": " + ex.getMessage()
            );
            ex.printStackTrace();
        }
    }

    // ====================================================
    // 3. QUALITY TEST GENERATION AFTER RFI COMMIT
    // ====================================================
    final Long qualityTestRfiId = rfi.getId();

    TransactionSynchronizationManager.registerSynchronization(
            new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    try {
                        RFI savedRfi = rfiRepository
                                .findById(qualityTestRfiId)
                                .orElse(null);

                        if (savedRfi != null) {
                            triggerQualityTests(savedRfi);
                        }
                    } catch (Exception ex) {
                        System.err.println(
                                "Quality test generation failed for RFI "
                                        + qualityTestRfiId + ": "
                                        + ex.getMessage()
                        );
                        ex.printStackTrace();
                    }
                }
            }
    );

    // ====================================================
    // 4. NOTIFY ALL RELEVANT USERS
    // ====================================================
    try {
        Set<String> recipientUserIds = new LinkedHashSet<>();

        // RFI creator
        addUserIds(recipientUserIds, rfi.getCreatedByUserId());

        // Assigned users
        addUserIds(recipientUserIds, rfi.getAssignedPersonUserId());

        // Representative
        addUserIds(recipientUserIds, rfi.getUserIdOfRepresentative());

        if (!recipientUserIds.isEmpty()) {
            String rfiNumber = rfi.getRfi_Id();
            String title = "RFI Closed Successfully";
            String body = "RFI " + rfiNumber
                    + " has been closed by the engineer.";

            String redirectUrl = "/rfi/log/" + rfi.getId();

            Map<String, String> notificationData = new HashMap<>();
            notificationData.put("type", "RFI_CLOSED");
            notificationData.put(
                    "referenceId",
                    String.valueOf(rfi.getId())
            );
            notificationData.put("referenceType", "RFI");
            notificationData.put("redirectUrl", redirectUrl);

            notificationService.notifyUsers(
                    recipientUserIds,
                    title,
                    body,
                    "RFI_CLOSED",
                    String.valueOf(rfi.getId()),
                    "RFI",
                    redirectUrl,
                    notificationData
            );
        }
    } catch (Exception ex) {
        System.err.println(
                "Failed to send closure notification for RFI ID "
                        + rfiId + ": " + ex.getMessage()
        );
        ex.printStackTrace();
    }

    return "RFI closed successfully";
}



	@Override
	public void autoCancelRFIs() {
		List<RFI> rfiList = rfiRepository.findAll();

		LocalDate today = LocalDate.now();

		for (RFI rfi : rfiList) {
			if (rfi.getDateOfInspection() != null) {
				LocalDate inspectionDate = rfi.getDateOfInspection();
				if (inspectionDate == null)
					continue;

				long daysBetween = ChronoUnit.DAYS.between(inspectionDate, today);

				// ✅ Cancel if more than 7 days have passed and not already in progress
				if (daysBetween > 7 && !isInProgress(rfi.getStatus())) {
					rfi.setStatus(EnumRfiStatus.CANCELLED);
					rfiRepository.save(rfi);
				}
			}
		}
	}

	private boolean isInProgress(EnumRfiStatus status) {
		return status == EnumRfiStatus.CON_INSP_ONGOING || status == EnumRfiStatus.AE_INSP_ONGOING
				|| status == EnumRfiStatus.INSPECTED_BY_CON || status == EnumRfiStatus.INSPECTED_BY_AE
				|| status == EnumRfiStatus.VALIDATION_PENDING || status == EnumRfiStatus.INSPECTION_DONE;
	}

	@Override
	public List<ProjectDTO> getProjects(String userId, String ContractorId, String Dept) {

	    if (userId == null || userId.trim().isEmpty()) {
	        return Collections.emptyList();
	    }

	    User user = loginRepo.findById(userId).orElse(null);

	    if (user == null) {
	        return Collections.emptyList();
	    }

	    if ("CON".equalsIgnoreCase(Dept)) {
	        return projectRepository.findAllowedProjects(userId, ContractorId);
	    }

	    return projectRepository.findDistinctProjectNames();
	}


	public List<String> getAllowedContractsforContractor(String userId) {

	    if (userId == null) {
	        return Collections.emptyList();
	    }

	    String contractorId = contractorRepo.findContractorIdByUserId(userId);
	    System.out.println("Resolved contractorId for user " + userId + ": " + contractorId);

	    List<ContractDropdownDTO> allowedContracts =
	                   getAllowedContractsForUser(userId, contractorId);

	    return allowedContracts.stream()
	            .map(ContractDropdownDTO::getContractIdFk)
	            .toList();
	}







	// ============================================================
    // GET ACCESS TYPE USING ALL RFI CATEGORY PERMISSIONS
    // ============================================================
    private String getRfiFilterAccessType(RfiFilterRequestDto request) {
    if (request == null || request.getUserId() == null
            || request.getUserId().isBlank()) {
        return "NO_ACCESS";
    }
    String userRole = request.getUserRole();
    String userType = request.getUserType();
    // IT Admin and Super User can access all eligible RFIs.
    if ("IT Admin".equalsIgnoreCase(userRole)
            || "Super User".equalsIgnoreCase(userRole)) {
        return "ADMIN";
    }
    // Data Admin, HOD, and DyHOD are restricted to assigned contracts.
    if ("Data Admin".equalsIgnoreCase(userRole)
            || "HOD".equalsIgnoreCase(userType)
            || "DyHOD".equalsIgnoreCase(userType)) {
        return "DATA_ADMIN";
    }
    // Other users are evaluated using category-specific permissions in SQL.
    RfiCategoryPermissionDto permissions =
            rfiRepository.findInspectionPagePermissions(request.getUserId().trim());
    if (permissions == null
            || (!permissions.isCanCreate()
                && !permissions.isCanInspect()
                && !permissions.isCanVerify())) {
        return "NO_ACCESS";
    }
    return "PERMISSION";
}
// ============================================================
// CONTRACTS FOR CURRENT USER
// ============================================================
private List<String> getRfiFilterContracts(RfiFilterRequestDto request) {
    String accessType = getRfiFilterAccessType(request);
    if ("DATA_ADMIN".equals(accessType)) {
        List<String> contractIds = rfiRepository.findAssignedContractIds(
                request.getUserId().trim());
        if (contractIds == null || contractIds.isEmpty()) {
            return Collections.singletonList("__NO_MATCH__");
        }
        return contractIds;
    }
    // Avoid an empty IN (:contracts) parameter for other access types.
    return Collections.singletonList("__NO_MATCH__");
}
// NORMALIZE REQUEST
    // ============================================================
    private void normalizeRfiFilter(
            RfiFilterRequestDto request) {
        if (request == null) {
            return;
        }
        if (request.getProjectId() != null
                && request.getProjectId().trim().isEmpty()) {
            request.setProjectId(null);
        }
        if (request.getContractId() != null
                && request.getContractId().trim().isEmpty()) {
            request.setContractId(null);
        }
        if (request.getStructureType() != null
                && request.getStructureType().trim().isEmpty()) {
            request.setStructureType(null);
        }
        if (request.getMaterialId() != null
                && request.getMaterialId().trim().isEmpty()) {
            request.setMaterialId(null);
        }
    }
    // ============================================================
    // RFI CATEGORY STRING
    // ============================================================
    private String getRfiFilterCategory(
            RfiFilterRequestDto request) {
        if (request.getRfiCategory() == null) {
            return null;
        }
        return request.getRfiCategory().name();
    }
     // ============================================================
     // RFI CATEGORY FILTER
     // ============================================================
     @Override
     public List<String> getRfiCategoriesFilter(
             RfiFilterRequestDto request) {
         normalizeRfiFilter(request);

		 Long rfiId = request.getRfiId() != null && request.getRfiId() > 0 ? request.getRfiId() : null;

         String accessType =
                 getRfiFilterAccessType(request);
         List<String> contracts =
                 getRfiFilterContracts(request);
         String filterStatus = getFilterStatusString(request);
         return rfiRepository.getRfiFilterCategories(
                 accessType,
                 request.getUserId(),
                 contracts,
                 request.getProjectId(),
                 request.getContractId(),
                 request.getStructureId(),
                 request.getStructureType(),
                 request.getTestId(),
                 request.getMaterialId(),
                 request.getQualityOrSafetyId(),
                 filterStatus,
                 rfiId
         );
     }
     // ============================================================
     // PROJECT FILTER
     // ============================================================
     @Override
     public List<ProjectFilterDto> getRfiProjectsFilter(
             RfiFilterRequestDto request) {
         normalizeRfiFilter(request);

		 Long rfiId = request.getRfiId() != null && request.getRfiId() > 0 ? request.getRfiId() : null;

         String accessType =
                 getRfiFilterAccessType(request);
         List<String> contracts =
                 getRfiFilterContracts(request);
         String rfiCategory =
                 getRfiFilterCategory(request);


         String filterStatus = getFilterStatusString(request);
         return rfiRepository.getRfiFilterProjects(
                 accessType,
                 request.getUserId(),
                 contracts,
                 rfiCategory,
                 request.getContractId(),
                 request.getTestId(),
                 request.getMaterialId(),
                 request.getStructureType(),
                 request.getStructureId(),
                 request.getQualityOrSafetyId(),
                 filterStatus,
                 rfiId
         );
     }
     // ============================================================
     // CONTRACT FILTER
     // ============================================================
     @Override
     public List<ContractFilterDto> getRfiContractsFilter(
             RfiFilterRequestDto request) {
         normalizeRfiFilter(request);

		 Long rfiId = request.getRfiId() != null && request.getRfiId() > 0 ? request.getRfiId() : null;

         String accessType =
                 getRfiFilterAccessType(request);
         List<String> contracts =
                 getRfiFilterContracts(request);
         String rfiCategory =
                 getRfiFilterCategory(request);
         String filterStatus = getFilterStatusString(request);
         return rfiRepository.getRfiFilterContracts(
                 accessType,
                 request.getUserId(),
                 contracts,
                 rfiCategory,
                 request.getProjectId(),
                 request.getTestId(),
                 request.getMaterialId(),
                 request.getStructureType(),
                 request.getStructureId(),
                 request.getQualityOrSafetyId(),
                 filterStatus,
                 rfiId
         );
     }
     // ============================================================
     // STRUCTURE TYPE FILTER
     // ============================================================
     @Override
     public List<StructureTypeFilterDto> getRfiStructureTypesFilter(
             RfiFilterRequestDto request) {
         normalizeRfiFilter(request);
         /*
          * Structure Type is applicable for:
          * WORK
          * QUALITY_OR_SAFETY
          *
          * Not applicable for MATERIAL.
          */
         if (request.getRfiCategory() == RfiCategory.MATERIAL) {
             return Collections.emptyList();
         }
		 Long rfiId = request.getRfiId() != null && request.getRfiId() > 0 ? request.getRfiId() : null;

         String accessType =
                 getRfiFilterAccessType(request);
         List<String> contracts =
                 getRfiFilterContracts(request);
         String rfiCategory =
                 getRfiFilterCategory(request);
         String filterStatus = getFilterStatusString(request);
         return rfiRepository.getRfiFilterStructureTypes(
                 accessType,
                 request.getUserId(),
                 contracts,
                 rfiCategory,
                 request.getProjectId(),
                 request.getContractId(),
                 request.getStructureId(),
                 request.getQualityOrSafetyId(),
                 filterStatus,
                 rfiId
         );
     }
     // ============================================================
     // STRUCTURE FILTER
     // ============================================================
     @Override
     public List<StructureFilterDto> getRfiStructuresFilter(
             RfiFilterRequestDto request) {
         normalizeRfiFilter(request);
         /*
          * Structure is applicable for:
          * WORK
          * QUALITY_OR_SAFETY
          *
          * Not applicable for MATERIAL.
          */
         if (request.getRfiCategory() == RfiCategory.MATERIAL) {
             return Collections.emptyList();
         }
		 Long rfiId = request.getRfiId() != null && request.getRfiId() > 0 ? request.getRfiId() : null;

         String accessType =
                 getRfiFilterAccessType(request);
         List<String> contracts =
                 getRfiFilterContracts(request);
         String rfiCategory =
                 getRfiFilterCategory(request);
         String filterStatus = getFilterStatusString(request);
         return rfiRepository.getRfiFilterStructures(
                 accessType,
                 request.getUserId(),
                 contracts,
                 rfiCategory,
                 request.getProjectId(),
                 request.getContractId(),
                 request.getStructureType(),
                 request.getQualityOrSafetyId(),
                 filterStatus,
                 rfiId
         );
     }
     // ============================================================
     // TEST NAME FILTER
     // ============================================================
     @Override
     public List<TestFilterDto> getRfiTestsFilter(
             RfiFilterRequestDto request) {
         normalizeRfiFilter(request);
         /*
          * Test names load only after a MATERIAL is selected.
          */
         if (request.getRfiCategory() != RfiCategory.MATERIAL
                 || request.getMaterialId() == null) {
             return Collections.emptyList();
         }
		 Long rfiId = request.getRfiId() != null && request.getRfiId() > 0 ? request.getRfiId() : null;

         String accessType =
                 getRfiFilterAccessType(request);
         List<String> contracts =
                 getRfiFilterContracts(request);
         String rfiCategory =
                 getRfiFilterCategory(request);
         String filterStatus = getFilterStatusString(request);
         return rfiRepository.getRfiFilterTests(
                 accessType,
                 request.getUserId(),
                 contracts,
                 rfiCategory,
                 request.getProjectId(),
                 request.getContractId(),
                 request.getMaterialId(),
                 filterStatus,
                 rfiId
         );
     }
     // ============================================================
     // MATERIAL FILTER
     // ============================================================
     @Override
     public List<MaterialFilterDto> getRfiMaterialsFilter(
             RfiFilterRequestDto request) {
         normalizeRfiFilter(request);
         /*
          * Material is applicable ONLY for MATERIAL.
          */
         if (request.getRfiCategory() != RfiCategory.MATERIAL) {
             return Collections.emptyList();
         }
		 Long rfiId = request.getRfiId() != null && request.getRfiId() > 0 ? request.getRfiId() : null;

         String accessType =
                 getRfiFilterAccessType(request);
         List<String> contracts =
                 getRfiFilterContracts(request);
         String rfiCategory =
                 getRfiFilterCategory(request);
         String filterStatus = getFilterStatusString(request);
         return rfiRepository.getRfiFilterMaterials(
                 accessType,
                 request.getUserId(),
                 contracts,
                 rfiCategory,
                 request.getProjectId(),
                 request.getContractId(),
                 null, // material list is not narrowed by test
                 filterStatus,
                 rfiId
         );
     }
     // ============================================================
     // QUALITY / SAFETY FILTER
     // ============================================================
     @Override
     public List<QualitySafetyFilterDto> getQualitySafetyFilter(
             RfiFilterRequestDto request) {
         normalizeRfiFilter(request);
         /*
          * Quality / Safety is applicable ONLY for
          * QUALITY_OR_SAFETY.
          */
         if (request.getRfiCategory() != null
                 && request.getRfiCategory()
                         != RfiCategory.QUALITY_OR_SAFETY) {
             return Collections.emptyList();
         }
			/*
			 * ========================== RFI ID ==========================
			 */
		 Long rfiId = request.getRfiId() != null && request.getRfiId() > 0 ? request.getRfiId() : null;
         String accessType =
                 getRfiFilterAccessType(request);
         List<String> contracts =
                 getRfiFilterContracts(request);
         String rfiCategory =
                 getRfiFilterCategory(request);
         String filterStatus = getFilterStatusString(request);
         return rfiRepository.getRfiFilterQualitySafety(
                 accessType,
                 request.getUserId(),
                 contracts,
                 request.getProjectId(),
                 request.getContractId(),
                 request.getStructureType(),
                 request.getStructureId(),
                 rfiCategory,
                 filterStatus,
                 rfiId
         );
     }








	 // ============================================================
	 // HELPER: CONVERT STATUS LIST TO STRING
	 // ============================================================

	 private String getFilterStatusString(
	         RfiFilterRequestDto request) {

	     if (request.getFilterStatus() == null
	             || request.getFilterStatus().isEmpty()) {
	         return null;
	     }

	     return request.getFilterStatus().stream()
	             .filter(Objects::nonNull)
	             .map(String::trim)
	             .filter(status -> !status.isEmpty())
	             .collect(Collectors.joining(","));
	 }


	@Override
	public List<ContractInfoProjection> getContractorRepresentatives() {
		return rfiRepository.getContractorRepresentatives();
	}



	private Integer parseIntOrNull(String value) {
	    if (value == null || value.isBlank()) return null;
	    try {
	        return Integer.parseInt(value.trim());
	    } catch (NumberFormatException e) {

	        return null;
	    }
	}


	private Double parseDoubleOrNull(String value) {

	    if (value == null || value.isBlank()) {
	        return null;
	    }

	    try {
	        return Double.parseDouble(value.trim());
	    } catch (NumberFormatException e) {
	        return null;
	    }
	}
	
	private String normalizeBillItem(String value) {
	    if (value == null || value.trim().isEmpty()) {
	        return null;
	    }
	    return java.util.Arrays.stream(value.split(","))
	            .map(String::trim)
	            .filter(s -> !s.isEmpty())
	            .distinct()
	            .collect(Collectors.joining(", "));
	}

//  private List<String> findTaskCodeUptoComponent(RFI rfi) {
//  Integer structureId = rfi.getStructure() != null ? Integer.valueOf(rfi.getStructure()) : null;
//  return rfiRepository.findTaskCodeUptoComponent(
//      rfi.getContractId(), rfi.getStructureType(), structureId, rfi.getComponent()
//  );
//}

	/** materialIds if sent, otherwise the ids of the material table rows. */
	// private String resolveMaterialIds(RFI_DTO dto) {
	//     if (dto.getMaterial() != null && !dto.getMaterial().isEmpty()) {
	//         return dto.getMaterial();
	//     }
		
	  
	//     return dto.getMaterial();
	// }

	// private String resolveMaterialTaskCode(String materialIds) {

	//     if (materialIds == null || materialIds.isEmpty()) {
	//         throw new RuntimeException(
	//             "At least one material must be selected for Material RFI."
	//         );
	//     }

	//     Set<String> distinctCodes = new LinkedHashSet<>();

	//     for (String materialId : materialIds) {

	//         if (materialId == null || materialId.trim().isEmpty()) {
	//             continue;
	//         }

	//         distinctCodes.add(materialId.trim());
	//     }

	//     if (distinctCodes.isEmpty()) {
	//         throw new RuntimeException("Invalid Material ID.");
	//     }

	//     if (distinctCodes.size() > 1) {
	//         System.err.println(
	//             "WARNING: Multiple materials selected "
	//             + distinctCodes
	//             + " -- using the first material ID for RFI generation."
	//         );
	//     }

	//     return distinctCodes.iterator().next();
	// }

	private String buildRfiId(RFI_DTO dto, RfiCategory category) {

	    String prefix;
	    String code;

	    switch (category) {
	        case WORK:
	            prefix = "RFI_W";
	            code = resolveWorkTaskCode(dto.getSelectedActivities());
	            break;

	        case MATERIAL:
	            prefix = "RFI_M";
	            code = dto.getMaterial();
	            break;

	        case QUALITY_OR_SAFETY:
	            boolean isSafety =
	                "SAFETY".equalsIgnoreCase(dto.getRfiDescription());

	            prefix = isSafety ? "RFI_SHE" : "RFI_QA";

	            code = lookupTaskCode(
	                findTaskCodeUptoStructure(dto, resolveContractId(dto)),
	                (isSafety ? "Safety" : "Quality")
	                    + " RFI (upto Structure level)"
	            );
	            break;

	        default:
	            prefix = "RFI";
	            code = "-";
	    }

	    long totalCount = rfiRepository.count() + 1;
	    String rfiNumber = String.format("RFI%04d", totalCount);
	    String revision = "R0";

	    return prefix + "_" + code + "_" + rfiNumber + "_" + revision;
	}

	/**
	 * Task code for a Work RFI. One activity -> its task code. Several
	 * activities/components -> the task code of the first selected activity
	 * (a warning is logged if the activities do not share one task code).
	 */
	private String resolveWorkTaskCode(List<String> selectedActivities) {

	    if (selectedActivities == null || selectedActivities.isEmpty()) {
	        throw new RuntimeException(
	            "At least one activity must be selected for Work RFI."
	        );
	    }

	    Set<String> distinctCodes = new LinkedHashSet<>();

	    for (String activity : selectedActivities) {
	        Integer activityId = Integer.valueOf(activity.trim());

	        distinctCodes.add(lookupTaskCode(
	            rfiRepository.findTaskCodeByActivityId(activityId),
	            "Work RFI activity ID: " + activityId
	        ));
	    }

	    if (distinctCodes.size() > 1) {
	        System.err.println("WARNING: Work RFI activities " + selectedActivities
	            + " have different task codes " + distinctCodes
	            + " -- using the first one for the RFI id.");
	    }

	    return distinctCodes.iterator().next();
	}

	/** contractId if sent, otherwise the contract field (same rule create() uses). */
	private String resolveContractId(RFI_DTO dto) {
	    String id = dto.getContractId() != null
	            ? dto.getContractId()
	            : dto.getContract();
	    if (id == null || id.trim().isEmpty()) {
	        throw new RuntimeException("Contract is required to generate the RFI id.");
	    }
	    return id.trim();
	}

	private List<String> findTaskCodeUptoStructure(RFI_DTO dto, String contractId) {
	    Integer structureId = dto.getStructure() != null
	            ? Integer.valueOf(dto.getStructure())
	            : null;
	    return rfiRepository.findTaskCodeUptoStructure(
	        contractId, dto.getStructureType(), structureId
	    );
	}

    private String lookupTaskCode(List<String> results, String context) {
        if (results.isEmpty()) {
            throw new RuntimeException("No task_code found in p6_activities for " + context
                + " -- check project/contract/structureType/structure/component match the activities data.");
        }
        if (results.size() > 1) {
            System.err.println("WARNING: multiple distinct task_code values found for " + context
                + ": " + results + " -- using the first one. This may indicate the narrower-query "
                + "assumption is wrong and truncation logic is actually needed instead.");
        }
        return results.get(0);
    }

    private int getNextSequence(String prefix, String code) {
        String base = prefix + "_" + code + "_";
        String likePattern = base + "%";
        List<String> existingIds = rfiRepository.findRfiIdsMatching(likePattern);
        int max = 0;
        for (String id : existingIds) {
            // "_" is a wildcard in SQL LIKE, so "RFI_M_5_%" also returns
            // "RFI_M_51_0003". Count only ids that really start with base.
            if (id == null || !id.startsWith(base)) continue;
            try {
                int n = Integer.parseInt(id.substring(base.length()));
                if (n > max) max = n;
            } catch (NumberFormatException ignored) { }
        }
        return max + 1;
    }


	@Override
	public RFI create(RFI_DTO dto, RfiCategory category) {

	    RFI rfi = new RFI();

	    rfi.setRfiCategory(category);
	    rfi.setRfi_Id(buildRfiId(dto, category));

	    rfi.setProject(dto.getProject());
	    rfi.setWork(dto.getWork());
	    rfi.setContract(dto.getContract());

	    String resolvedContractId =
	            dto.getContractId() != null
	                    ? dto.getContractId()
	                    : dto.getContract();

	    rfi.setContractId(resolvedContractId);

	    rfi.setStructureType(dto.getStructureType());
	    rfi.setStructure(dto.getStructure());
	    rfi.setComponent(dto.getComponent());
	    rfi.setElement(dto.getElement());
	    rfi.setActivity(dto.getActivity());
	    rfi.setRfiDescription(dto.getRfiDescription());
	    rfi.setAction(dto.getAction());
	    rfi.setTypeOfRFI(dto.getTypeOfRFI());

	    rfi.setNameOfRepresentative(
	            dto.getNameOfRepresentative()
	    );

	    rfi.setUserIdOfRepresentative(
	            dto.getUserIdOfRepresentative() != null
	                    ? dto.getUserIdOfRepresentative()
	                    : dto.getContractorRepresentative()
	    );

	    rfi.setLocation(dto.getLocation());
	    rfi.setDescription(dto.getDescription());
	    rfi.setTimeOfInspection(dto.getTimeOfInspection());
	    rfi.setDateOfInspection(dto.getDateOfInspection());
	    rfi.setClientDepartment(dto.getClientDepartment());

	    if ("No".equalsIgnoreCase(dto.getRfiRequired())) {
	        rfi.setDateOfSubmission(dto.getProgressDate());
	    } else {
	        rfi.setDateOfSubmission(LocalDate.now());
	    }

	    String dyHodUserId =
	            contractRepository
	                    .findDyHodUserIdByContractId(resolvedContractId)
	                    .orElseThrow(() -> new IllegalStateException(
	                            "No DyHOD user configured for contract ID: "
	                                    + resolvedContractId
	                    ));

	    rfi.setDyHodUserId(dyHodUserId);

	    rfi.setAssignedPersonUserId(
	            dto.getAssignedPersonUserId()
	    );

	    List<String> enclosureIds =
	            dto.getSelectedEnclosures() != null
	                    ? dto.getSelectedEnclosures()
	                    : dto.getEnclosures();

	    rfi.setEnclosuresList(enclosureIds);


	    rfi.setStatus(EnumRfiStatus.CREATED);
	    rfi.setIsDeleted(false);

	    if (rfi.getInspectionDetails() != null) {
	        rfi.getInspectionDetails()
	                .forEach(d -> d.setRfi(rfi));
	    }

	    if (rfi.getChecklistItems() != null) {
	        rfi.getChecklistItems()
	                .forEach(c -> c.setRfi(rfi));
	    }

	    if (rfi.getEnclosure() != null) {
	        rfi.getEnclosure()
	                .forEach(e -> e.setRfi(rfi));
	    }

	    if (rfi.getRfiValidations() != null) {
	        rfi.getRfiValidations()
	                .forEach(v -> v.setRfi(rfi));
	    }

	    if (rfi.getAttachments() != null) {
	        rfi.getAttachments()
	                .forEach(a -> a.setRfi(rfi));
	    }


	    rfi.setRfiRequired(dto.getRfiRequired());

	    rfi.setBoqItem(
	            dto.getBoqItemRequired() != null
	                    && dto.getBoqItemRequired().equalsIgnoreCase("Yes")
	                    ? dto.getBoqItem()
	                    : null
	    );

	    if (dto.getP6ActivityIdFk() != null
	            && !dto.getP6ActivityIdFk().isEmpty()) {

	        rfi.setP6ActivityId(
	                String.join(",", dto.getP6ActivityIdFk())
	        );
	    }

	    /*
	     * WORK RFI:
	     * Save one Measurements row for each activity.
	     */
	    if (category == RfiCategory.WORK
	            && dto.getActivities() != null
	            && !dto.getActivities().isEmpty()) {

	        List<Measurements> measurementRows =
	                dto.getActivities()
	                        .stream()
	                        .map(row -> {

	                            Measurements measurement =
	                                    new Measurements();

	                            measurement.setRfi(rfi);

	                            Integer activityId =
	                                    row.getActivityId() != null
	                                            ? row.getActivityId()
	                                            : row.getId();

	                            measurement.setActivityIdFk(
	                                    activityId
	                            );

	                            measurement.setActivityName(
	                                    row.getActivityName() != null
	                                            ? row.getActivityName()
	                                            : row.getActivity()
	                            );

	                            measurement.setComponent(
	                                    row.getComponent()
	                            );

	                            measurement.setElement(
	                                    row.getElement()
	                            );

	                            measurement.setMeasurementType(
	                                    row.getMeasurementType()
	                            );

	                            measurement.setUnits(
	                                    row.getUnits()
	                            );

	                            measurement.setLength(
	                                    parseDoubleOrNull(
	                                            row.getLength()
	                                    )
	                            );

	                            measurement.setBreadth(
	                                    parseDoubleOrNull(
	                                            row.getBreadth()
	                                    )
	                            );

	                            measurement.setHeight(
	                                    parseDoubleOrNull(
	                                            row.getHeight()
	                                    )
	                            );

	                            measurement.setWeight(
	                                    parseDoubleOrNull(
	                                            row.getWeight()
	                                    )
	                            );

	                            measurement.setNoOfItems(
	                                    parseIntOrNull(
	                                            row.getNo()
	                                    )
	                            );

	                            measurement.setTotalQty(
	                                    parseDoubleOrNull(
	                                            row.getTotalQty()
	                                    )
	                            );
	                            measurement.setDescription(row.getDescription());
	                            measurement.setBillItem(normalizeBillItem(row.getBillItem()));
	                            measurement.setBoqItemId(row.getBoqItemId());

	                            return measurement;
	                        })
	                        .collect(Collectors.toList());

	        rfi.setMeasurements(measurementRows);
	    }

	    if (dto.getItem() != null) {
	        rfi.setItem(
	                parseIntOrNull(dto.getItem())
	        );
	    }

	    //String materialIds = resolveMaterialIds(dto);

	    rfi.setMaterialCode(dto.getMaterial());

	    if (dto.getBatchNo() != null) {
	        rfi.setBatchLotNo(dto.getBatchNo());
	    }

	    if (dto.getInspectionType() != null) {
	        rfi.setInspectionType(
	                dto.getInspectionType()
	        );
	    }

	    // if (dto.getMaterials() != null
	    //         && !dto.getMaterials().isEmpty()) {

	    //     List<MaterialsRfi> materialRows =
	    //             dto.getMaterials()
	    //                     .stream()
	    //                     .map(row -> {

	    //                         MaterialsRfi m =
	    //                                 new MaterialsRfi();

	    //                         try {

	    //                             m.setMaterialName(
	    //                                     Integer.parseInt(
	    //                                             row.getId()
	    //                                     )
	    //                             );

	    //                         } catch (NumberFormatException e) {

	    //                             throw new RuntimeException(
	    //                                     "Cannot save material row '"
	    //                                             + row.getMaterialName()
	    //                                             + "': id '"
	    //                                             + row.getId()
	    //                                             + "' is not a valid numeric material id "
	    //                                             + "(materials_rfi.material_name is an integer column).",
	    //                                     e
	    //                             );
	    //                         }

	    //                         m.setInspectionQuantity(
	    //                                 row.getQuantity() != null
	    //                                         && !row.getQuantity().isBlank()
	    //                                         ? new BigDecimal(
	    //                                                 row.getQuantity()
	    //                                         )
	    //                                         : null
	    //                         );

	    //                         m.setRfi(rfi);

	    //                         return m;
	    //                     })
	    //                     .collect(Collectors.toList());

	    //     rfi.setMaterialsRfiList(materialRows);
	    // }

		if (category == RfiCategory.MATERIAL
        && dto.getMaterials() != null
        && !dto.getMaterials().isEmpty()) {

      String qty = dto.getMaterials().get(0).getQuantity();

       MaterialsRfi m = new MaterialsRfi();
       m.setMaterialCode(dto.getMaterial());
	   m.setMaterialName(dto.getMaterials().get(0).getMaterialName());
       m.setInspectionQuantity(
            qty == null || qty.isBlank() ? null : new BigDecimal(qty));
        m.setRfi(rfi);   // fills rfi_id_fk

       rfi.setMaterialsRfiList(new ArrayList<>(List.of(m)));
        }

	    rfi.setCreatedByUserId(
	            dto.getCreatedByUserId()
	    );

	    rfi.setCreatedBy(
	            dto.getCreatedByUserName()
	    );

	    rfi.setProjectId(
	            dto.getProjectId() != null
	                    ? dto.getProjectId()
	                    : dto.getProject()
	    );

	    rfi.setStructureId(
	            parseIntOrNull(
	                    dto.getStructureId() != null
	                            ? dto.getStructureId()
	                            : dto.getStructure()
	            )
	    );

	    List<String> activityIds =
	            dto.getSelectedActivities();

	    rfi.setActivityList(activityIds);

	    List<String> rfiDescriptionIds =
	            dto.getRfiDescriptions() != null
	                    ? dto.getRfiDescriptions()
	                    : dto.getSelectedRfiDescriptions();

	    rfi.setRfiDescriptionList(
	            rfiDescriptionIds
	    );

	    rfi.setChainageFrom(
	    	    dto.getChainageFrom() == null || dto.getChainageFrom().isBlank()
	    	        ? null
	    	        : dto.getChainageFrom().trim()
	    	);

	    	rfi.setChainageTo(
	    	    dto.getChainageTo() == null || dto.getChainageTo().isBlank()
	    	        ? null
	    	        : dto.getChainageTo().trim()
	    	);

	    	rfi.setLayer(
	    	    dto.getLayer() == null || dto.getLayer().isBlank()
	    	        ? null
	    	        : dto.getLayer().trim()
	    	);

	    if (category == RfiCategory.WORK) {

	        if (dto.getRfiRequired().equalsIgnoreCase("no")) {

	            rfi.setContractorSubmittedOn(
	                    LocalDateTime.now()
	            );

	            rfi.setInspectionMode("OFFLINE");

	            rfi.setStatus(
	                    EnumRfiStatus.AE_INSP_PENDING
	            );
	        }
	    }

	    if (category != RfiCategory.MATERIAL) {

	        String contractId =
	                dto.getContractId() != null
	                        ? dto.getContractId()
	                        : dto.getContract();

	        String structureType =
	                dto.getStructureType();

	        String structureId =
	                dto.getStructureId() != null
	                        ? dto.getStructureId()
	                        : dto.getStructure();

	        AssignExecutiveLog latestExecutive =
	                assignExecutiveRepository
	                        .findTopByContractIdAndStructureTypeAndStructureIdOrderByAssignedAtDesc(
	                                contractId,
	                                structureType,
	                                structureId
	                        );

	        if (latestExecutive != null) {

	            rfi.setAssignedPersonClient(
	                    latestExecutive.getAssignedPersonClient()
	            );

	            rfi.setClientDepartment(
	                    latestExecutive.getAssignedPersonDepartment()
	            );

	            rfi.setAssignedPersonUserId(
	                    latestExecutive.getAssignedPersonUserId()
	            );
	        }
	    }


			  if (category == RfiCategory.MATERIAL) {

	        if (dto.getMaterial() == null || dto.getMaterial().isBlank()) {
	            throw new IllegalArgumentException("Material is required");
	        }
	        if (dto.getTestIds() == null || dto.getTestIds().isEmpty()) {
	            throw new IllegalArgumentException("Select at least one test");
	        }

	        rfi.setMaterialCode(dto.getMaterial());
	          rfi.setTestIds(dto.getTestIds().stream()
	                .map(String::valueOf)
	                .collect(Collectors.joining(",")));
	    }

		// =====================================================
		// SAVE RFI
		// =====================================================
		RFI savedRfi = rfiRepository.save(rfi);
		triggerQualityTests(savedRfi);

		// =====================================================
		// SEND NOTIFICATIONS TO ASSIGNED USERS AND CONTRACTOR
		// =====================================================
		Set<String> notificationRecipients = new LinkedHashSet<>();

		// 1. Collect assigned client/executive user IDs
		if (savedRfi.getAssignedPersonUserId() != null
		        && !savedRfi.getAssignedPersonUserId().isBlank()) {

		    Arrays.stream(savedRfi.getAssignedPersonUserId().split(","))
		            .map(String::trim)
		            .filter(userId -> !userId.isEmpty())
		            .forEach(notificationRecipients::add);
		}

		// 2. Collect contractor representative user IDs
		if (savedRfi.getUserIdOfRepresentative() != null
		        && !savedRfi.getUserIdOfRepresentative().isBlank()) {

		    Arrays.stream(savedRfi.getUserIdOfRepresentative().split(","))
		            .map(String::trim)
		            .filter(userId -> !userId.isEmpty())
		            .forEach(notificationRecipients::add);
		}

		// =====================================================
		// CREATE AND SEND NOTIFICATION
		// =====================================================
		if (!notificationRecipients.isEmpty()) {

		    // Format category name: QUALITY_OR_SAFETY -> quality or safety
		    String categoryName;

		    switch (category) {
		        case MATERIAL:
		            categoryName = "Material";
		            break;
		        case QUALITY_OR_SAFETY:
		            categoryName = "Quality or Safety";
		            break;
		        case WORK:
		            categoryName = "Work";
		            break;
		        default:
		            categoryName = category.name().replace("_", " ");
		            break;
		    }

		    String messageBody = categoryName
		            + " RFI raised and assigned to you.";

		    // Store only the relative redirect path
		    String redirectUrl = "/rfi/inspection/"
		            + savedRfi.getId();

		    Map<String, String> notificationData = new HashMap<>();

		    notificationData.put("type", "RFI_CREATED");
		    notificationData.put(
		            "referenceId",
		            String.valueOf(savedRfi.getId())
		    );
		    notificationData.put("referenceType", "RFI");
		    notificationData.put("redirectUrl", redirectUrl);

		    notificationService.notifyUsers(
		            notificationRecipients,
		            "New RFI Created",
		            messageBody,
		            "RFI_CREATED",
		            String.valueOf(savedRfi.getId()),
		            "RFI",
		            redirectUrl,
		            notificationData
		    );
		}

		return savedRfi;
	}

	
	private String incrementRevision(String rfiId) {

	    if (rfiId == null || rfiId.trim().isEmpty()) {
	        return rfiId;
	    }

	    int lastUnderscore = rfiId.lastIndexOf("_");

	    if (lastUnderscore == -1) {
	        return rfiId + "_R1";
	    }

	    String lastPart = rfiId.substring(lastUnderscore + 1);

	    if (lastPart.startsWith("R")) {
	        try {
	            int revision = Integer.parseInt(lastPart.substring(1));
	            return rfiId.substring(0, lastUnderscore) + "_R" + (revision + 1);
	        } catch (NumberFormatException e) {
	            return rfiId.substring(0, lastUnderscore) + "_R1";
	        }
	    }

	    return rfiId + "_R1";
	}


	@Override
	public RFI update(Long id, RFI_DTO dto, RfiCategory category) {

	    RFI existing =
	            rfiRepository
	                    .findByIdAndRfiCategory(id, category)
	                    .orElseThrow(() ->
	                            new RuntimeException(
	                                    category
	                                            + " RFI not found with id: "
	                                            + id
	                            )
	                    );

	    existing.setProject(dto.getProject());
	    existing.setWork(dto.getWork());
	    existing.setContract(dto.getContract());

	    existing.setContractId(
	            dto.getContractId() != null
	                    ? dto.getContractId()
	                    : dto.getContract()
	    );

	    existing.setStructureType(dto.getStructureType());
	    existing.setStructure(dto.getStructure());
	    existing.setComponent(dto.getComponent());
	    existing.setElement(dto.getElement());

	    existing.setChainageFrom(dto.getChainageFrom());
	    existing.setChainageTo(dto.getChainageTo());
	    existing.setLayer(dto.getLayer());

	    existing.setAction(dto.getAction());
	    existing.setTypeOfRFI(dto.getTypeOfRFI());

	    existing.setNameOfRepresentative(
	            dto.getNameOfRepresentative()
	    );

	    existing.setUserIdOfRepresentative(
	            dto.getUserIdOfRepresentative() != null
	                    ? dto.getUserIdOfRepresentative()
	                    : dto.getContractorRepresentative()
	    );

	    existing.setLocation(dto.getLocation());
	    existing.setDescription(dto.getDescription());
	    existing.setTimeOfInspection(dto.getTimeOfInspection());

	    if ("No".equalsIgnoreCase(dto.getRfiRequired())) {

	        existing.setDateOfSubmission(
	                dto.getProgressDate()
	        );

	    } else {

	        existing.setDateOfSubmission(
	                dto.getDateOfSubmission()
	        );
	    }

	    existing.setDateOfInspection(
	            dto.getDateOfInspection()
	    );

	    existing.setDyHodUserId(
	            dto.getDyHodUserId()
	    );

	    existing.setRfiRequired(
	            dto.getRfiRequired()
	    );

	    existing.setBoqItem(
	            dto.getBoqItemRequired() != null
	                    && dto.getBoqItemRequired()
	                            .equalsIgnoreCase("Yes")
	                    ? dto.getBoqItem()
	                    : null
	    );

	    List<String> enclosureIds =
	            dto.getSelectedEnclosures() != null
	                    ? dto.getSelectedEnclosures()
	                    : dto.getEnclosures();

	    existing.setEnclosuresList(enclosureIds);

	    existing.setActivityList(
	            dto.getSelectedActivities()
	    );

	    existing.setProjectId(
	            dto.getProjectId() != null
	                    ? dto.getProjectId()
	                    : dto.getProject()
	    );

	    existing.setStructureId(
	            parseIntOrNull(
	                    dto.getStructureId() != null
	                            ? dto.getStructureId()
	                            : dto.getStructure()
	            )
	    );

	    List<String> rfiDescriptionIds =
	            dto.getRfiDescriptions() != null
	                    ? dto.getRfiDescriptions()
	                    : dto.getSelectedRfiDescriptions();

	    existing.setRfiDescriptionList(
	            rfiDescriptionIds
	    );

	    if (dto.getP6ActivityIdFk() != null
	            && !dto.getP6ActivityIdFk().isEmpty()) {

	        existing.setP6ActivityId(
	                String.join(
	                        ",",
	                        dto.getP6ActivityIdFk()
	                )
	        );
	    }

	    if (dto.getInspectionType() != null) {

	        existing.setInspectionType(
	                dto.getInspectionType()
	        );
	    }

	    String action = dto.getAction() == null
	            ? ""
	            : dto.getAction().trim();

	    if ("Reschedule".equalsIgnoreCase(action)) {

	        existing.setStatus(
	                EnumRfiStatus.RESCHEDULED
	        );

	    } else if ("Reassign".equalsIgnoreCase(action)) {

	        existing.setStatus(
	                EnumRfiStatus.REASSIGNED
	        );

	    } else {

	        existing.setStatus(
	                EnumRfiStatus.UPDATED
	        );
	    }

	    /*
	     * WORK RFI:
	     * Replace existing measurement rows with the
	     * latest activity-wise measurement values.
	     */
	    if (category == RfiCategory.WORK) {

	        existing.getMeasurements().clear();

	        if (dto.getActivities() != null
	                && !dto.getActivities().isEmpty()) {

	            List<Measurements> measurementRows =
	                    dto.getActivities()
	                            .stream()
	                            .map(row -> {

	                                Measurements measurement =
	                                        new Measurements();

	                                measurement.setRfi(existing);

	                                Integer activityId =
	                                        row.getActivityId() != null
	                                                ? row.getActivityId()
	                                                : row.getId();

	                                measurement.setActivityIdFk(
	                                        activityId
	                                );

	                                measurement.setActivityName(
	                                        row.getActivityName() != null
	                                                ? row.getActivityName()
	                                                : row.getActivity()
	                                );

		                            measurement.setComponent(
		                                    row.getComponent()
		                            );

		                            measurement.setElement(
		                                    row.getElement()
		                            );

	                                measurement.setMeasurementType(
	                                        row.getMeasurementType()
	                                );

	                                measurement.setUnits(
	                                        row.getUnits()
	                                );

	                                measurement.setLength(
	                                        parseDoubleOrNull(
	                                                row.getLength()
	                                        )
	                                );

	                                measurement.setBreadth(
	                                        parseDoubleOrNull(
	                                                row.getBreadth()
	                                        )
	                                );

	                                measurement.setHeight(
	                                        parseDoubleOrNull(
	                                                row.getHeight()
	                                        )
	                                );

	                                measurement.setWeight(
	                                        parseDoubleOrNull(
	                                                row.getWeight()
	                                        )
	                                );

	                                measurement.setNoOfItems(
	                                        parseIntOrNull(
	                                                row.getNo()
	                                        )
	                                );

	                                measurement.setTotalQty(
	                                        parseDoubleOrNull(
	                                                row.getTotalQty()
	                                        )
	                                );
	                                measurement.setDescription(row.getDescription());
	                                measurement.setBillItem(normalizeBillItem(row.getBillItem()));
	                                measurement.setBoqItemId(row.getBoqItemId());

	                                return measurement;
	                            })
	                            .collect(Collectors.toList());

	            existing.getMeasurements()
	                    .addAll(measurementRows);
	        }
	    }

	    if (dto.getItem() != null) {

	        existing.setItem(
	                parseIntOrNull(dto.getItem())
	        );
	    }

	    if (dto.getBatchNo() != null) {

	        existing.setBatchLotNo(
	                dto.getBatchNo()
	        );
	    }

	    // if (dto.getMaterials() != null
	    //         && !dto.getMaterials().isEmpty()) {

	    //     List<MaterialsRfi> materialRows =
	    //             dto.getMaterials()
	    //                     .stream()
	    //                     .map(row -> {

	    //                         MaterialsRfi m =
	    //                                 new MaterialsRfi();

	    //                         try {

	    //                             m.setMaterialName(
	    //                                     Integer.parseInt(
	    //                                             row.getId()
	    //                                     )
	    //                             );

	    //                         } catch (NumberFormatException e) {

	    //                             throw new RuntimeException(
	    //                                     "Cannot save material row '"
	    //                                             + row.getMaterialName()
	    //                                             + "': id '"
	    //                                             + row.getId()
	    //                                             + "' is not a valid numeric material id "
	    //                                             + "(materials_rfi.material_name is an integer column).",
	    //                                     e
	    //                             );
	    //                         }

	    //                         m.setInspectionQuantity(
	    //                                 row.getQuantity() != null
	    //                                         && !row.getQuantity().isBlank()
	    //                                         ? new BigDecimal(
	    //                                                 row.getQuantity()
	    //                                         )
	    //                                         : null
	    //                         );

	    //                         m.setRfi(existing);

	    //                         return m;
	    //                     })
	    //                     .collect(Collectors.toList());

		// 		        existing.getMaterialsRfiList()
		// 		                .clear();

		// 		        existing.getMaterialsRfiList()
		// 		                .addAll(materialRows);
		// 		    }
		    existing.setIsDeleted(false);
		    existing.setReasonForDelete(null);

		    
		    String updatedRfiId = incrementRevision(existing.getRfi_Id());
		    existing.setRfi_Id(updatedRfiId);

			RFI savedRfi = rfiRepository.save(existing);

			// Collect the same assigned users and contractor representative.
			Set<String> notificationRecipients = new LinkedHashSet<>();

			if (savedRfi.getAssignedPersonUserId() != null
			        && !savedRfi.getAssignedPersonUserId().isBlank()) {

			    Arrays.stream(savedRfi.getAssignedPersonUserId().split(","))
			            .map(String::trim)
			            .filter(userId -> !userId.isEmpty())
			            .forEach(notificationRecipients::add);
			}

			if (savedRfi.getUserIdOfRepresentative() != null
			        && !savedRfi.getUserIdOfRepresentative().isBlank()) {

			    Arrays.stream(savedRfi.getUserIdOfRepresentative().split(","))
			            .map(String::trim)
			            .filter(userId -> !userId.isEmpty())
			            .forEach(notificationRecipients::add);
			}

			if (!notificationRecipients.isEmpty()) {

			    String categoryName;

			    switch (category) {
			        case MATERIAL:
			            categoryName = "Material";
			            break;
			        case QUALITY_OR_SAFETY:
			            categoryName = "Quality or Safety";
			            break;
			        case WORK:
			            categoryName = "Work";
			            break;
			        default:
			            categoryName = category.name().replace("_", " ");
			    }



			    String title;
			    String messageBody;
			    String notificationType;

			    if ("Reschedule".equalsIgnoreCase(action)) {

			        title = "RFI Rescheduled";
			        messageBody = categoryName
			                + " RFI has been rescheduled.";
			        notificationType = "RFI_RESCHEDULED";

			    } else if ("Reassign".equalsIgnoreCase(action)) {

			        title = "RFI Reassigned";
			        messageBody = categoryName
			                + " RFI has been reassigned to you.";
			        notificationType = "RFI_REASSIGNED";

			    } else {

			        title = "RFI Updated";
			        messageBody = categoryName
			                + " RFI details have been updated.";
			        notificationType = "RFI_UPDATED";
			    }

			    String redirectUrl =
			            "/rfi/inspection/" + savedRfi.getId();

			    Map<String, String> notificationData = new HashMap<>();
			    notificationData.put("type", notificationType);
			    notificationData.put(
			            "referenceId",
			            String.valueOf(savedRfi.getId())
			    );
			    notificationData.put("referenceType", "RFI");
			    notificationData.put("redirectUrl", redirectUrl);

			    notificationService.notifyUsers(
			            notificationRecipients,
			            title,
			            messageBody,
			            notificationType,
			            String.valueOf(savedRfi.getId()),
			            "RFI",
			            redirectUrl,
			            notificationData
			    );
			}

			return savedRfi;
				}







@Override
public List<RfiListRfiCategoryBased> getRfiCategoryBasedList(
        RfiCategory category,
        String userId,
        String userRole,
        String userType,
        String userDepartment) {

    System.out.println("====================================================");
    System.out.println("RFI CATEGORY BASED LIST - START");
    System.out.println("====================================================");

    System.out.println("User ID         : " + userId);
    System.out.println("User Role       : " + userRole);
    System.out.println("User Type       : " + userType);
    System.out.println("User Department : " + userDepartment);
    System.out.println("RFI Category    : " + category);

    // ====================================================
    // 1. VALIDATE INPUT
    // ====================================================

    if (userId == null || userId.isBlank() || category == null) {
        System.out.println("ACCESS DENIED: Invalid user ID or category");
        return Collections.emptyList();
    }

    // ====================================================
    // 2. ADMIN CHECK
    // ====================================================

    boolean isAdmin =
            "IT Admin".equalsIgnoreCase(userRole)
            || "Super User".equalsIgnoreCase(userRole);

    // ====================================================
    // 3. DATA ADMIN CHECK
    // ====================================================

    boolean isDataAdmin =
            "Data Admin".equalsIgnoreCase(userRole)
            || "HOD".equalsIgnoreCase(userType)
            || "DyHOD".equalsIgnoreCase(userType);

    String accessType;
    List<String> contracts = Collections.emptyList();

    boolean canCreate = false;
    boolean canInspect = false;
    boolean canVerify = false;
    boolean canValidate = false;
    boolean canView = false;

    // ====================================================
    // 4. RESOLVE ACCESS TYPE
    // ====================================================

    if (isAdmin) {

        accessType = "ADMIN";

        canCreate = true;
        canInspect = true;
        canVerify = true;
        canValidate = true;
        canView = true;

        System.out.println("ACCESS TYPE : ADMIN");

    } else if (isDataAdmin) {

        accessType = "DATA_ADMIN";

        contracts = Optional.ofNullable(
                rfiRepository.findAssignedContractIds(userId)
        ).orElse(Collections.emptyList());

        if (contracts.isEmpty()) {
            System.out.println(
                    "ACCESS DENIED: No contracts assigned to Data Admin"
            );
            return Collections.emptyList();
        }

        System.out.println("ACCESS TYPE : DATA_ADMIN");
        System.out.println("Assigned Contracts : " + contracts);

    } else {

        // Same permission lookup as /rfi-details.
        RfiCategoryPermissionDto permission =
                rfiRepository.findInspectionPagePermissions(userId);

        if (permission == null) {
            System.out.println("ACCESS DENIED: No permission record");
            return Collections.emptyList();
        }

        canCreate = permission.isCanCreate();
        canInspect = permission.isCanInspect();
        canVerify = permission.isCanVerify();
        canValidate = permission.isCanValidate();
        canView = permission.isCanView();

        System.out.println("Can Create   : " + canCreate);
        System.out.println("Can Inspect  : " + canInspect);
        System.out.println("Can Verify   : " + canVerify);
        System.out.println("Can Validate : " + canValidate);
        System.out.println("Can View     : " + canView);

        // At least one RFI permission is required.
        if (!canCreate
                && !canInspect
                && !canVerify
                && !canValidate
                && !canView) {

            System.out.println("ACCESS DENIED: No RFI permissions");
            return Collections.emptyList();
        }

        accessType = "PERMISSION";

        // ====================================================
        // IMPORTANT:
        // If canView is enabled, load the user's assigned
        // contracts so VIEW can return all RFIs belonging
        // to those contracts in the requested category.
        // ====================================================

        if (canView) {

            contracts = Optional.ofNullable(
                    rfiRepository.findAssignedContractIds(userId)
            ).orElse(Collections.emptyList());

            System.out.println(
                    "VIEW PERMISSION ENABLED - ASSIGNED CONTRACTS: "
                            + contracts
            );
        }

        System.out.println("ACCESS TYPE : PERMISSION");
    }

    // ====================================================
    // 5. PREVENT EMPTY CONTRACT COLLECTIONS
    // ====================================================

    if (contracts == null || contracts.isEmpty()) {
        contracts = Collections.singletonList("__NO_MATCH__");
    }

    // ====================================================
    // 6. FETCH CATEGORY-BASED RFI LIST
    // ====================================================

    System.out.println("----------------------------------------------------");
    System.out.println("FINAL ACCESS TYPE : " + accessType);
    System.out.println("FINAL CATEGORY    : " + category.name());
    System.out.println("FINAL CONTRACTS   : " + contracts);
    System.out.println("----------------------------------------------------");

    List<RfiListRfiCategoryBased> result =
            rfiRepository.findRfiCategoryBasedList(
                    category.name(),
                    userId,
                    accessType,
                    contracts,
                    canCreate,
                    canInspect,
                    canVerify,
                    canValidate,
                    canView
            );

    System.out.println(
            "RFI CATEGORY RESULT COUNT : "
                    + (result != null ? result.size() : 0)
    );

    return result != null ? result : Collections.emptyList();
}












			@Override
			public List<RfiDescriptionDTO> getRfiDescriptionsByCategory(
			        String rfiCategory,
			        String materialId) {

			    List<RfiDescription> descriptions;

			    if ("MATERIAL".equalsIgnoreCase(rfiCategory)) {

			        if (materialId == null) {
			            return Collections.emptyList();
			        }

			        descriptions =
			                rfiDescriptionRepository.findByRfiCategoryAndMaterialId(
			                        rfiCategory,
			                        materialId
			                );

			    } else {
			        descriptions =
			                rfiDescriptionRepository.findByRfiCategory(rfiCategory);
			    }

			    return descriptions.stream()
			            .map(desc -> new RfiDescriptionDTO(
			                    desc.getId(),
			                    desc.getRfiDescription(),
			                    desc.getPmisCalc(),
			                    desc.getEnclosures() == null
			                            || desc.getEnclosures().isBlank()
			                            ? Collections.emptyList()
			                            : Arrays.stream(desc.getEnclosures().split(","))
			                                    .map(String::trim)
			                                    .collect(Collectors.toList())
			            ))
			            .collect(Collectors.toList());
			}




    @Override
    public Map<String, Integer> getLayerRangeForStructureType(String structureType) {
        List<String> names = rfiRepository.findActivityNamesByStructureType(structureType);
        int min = Integer.MAX_VALUE;
        int max = 0;
        boolean found = false;
        for (String name : names) {
            if (name == null) continue;
            Matcher m = LAYER_PATTERN.matcher(name.trim());
            if (m.matches()) {
                int n = Integer.parseInt(m.group(1));
                found = true;
                if (n < min) min = n;
                if (n > max) max = n;
            }
        }
        Map<String, Integer> result = new HashMap<>();
        result.put("minLayer", found ? min : 1);
        result.put("maxLayer", found ? max : 0);
        return result;
    }

    @Override
    public Map<String, Object> getScopeForChainageActivity(
            String structureType, String fromChainage, String toChainage, Integer layer) {
    	Double fromChainageVal;
    	Double toChainageVal;
    	try {
    	    fromChainageVal = Double.parseDouble(fromChainage);
    	    toChainageVal = Double.parseDouble(toChainage);
    	} catch (NumberFormatException e) {
    	    throw new IllegalArgumentException("Chainage values must be numeric: " + fromChainage + ", " + toChainage);
    	}

    	List<Object[]> rows = rfiRepository.findScopeAndCompletedForChainage(
    	    structureType, layer, fromChainageVal, toChainageVal
    	);

        if (rows.isEmpty()) {
            return null;
        }

        Object[] row = rows.get(0);
        Map<String, Object> result = new HashMap<>();
        result.put("activityName", row[0]);
        result.put("unit", row[1]);
        result.put("scope", row[2]);
        result.put("completed", row[3]);
        return result;
    }

    @Override
    public List<InspectionItemProjection> getInspectionItems() {
        return rfiRepository.findAllItems();
    }

    @Override
    @Transactional(readOnly = true)
    public List<InspectionSubCategoryProjection> getAllMaterials() {
        return rfiRepository.findAllMaterials();
    }

    @Override
    public List<InspectionSubCategoryProjection> getMaterialsByItemId(Integer itemId) {
        return rfiRepository.findMaterialsByItemId(itemId);
    }

    @Override
    public List<InspectionTypeProjection> getInspectionTypes() {
        return rfiRepository.findAllInspectionTypes();
    }
    @Override
    public List<InspectionSubCategoryProjection> getMaterialsByIds(List<Integer> ids) {
        return rfiRepository.findMaterialsByIds(ids);
    }
    public Optional<RFI> getByIdAndCategory(Long id, RfiCategory category) {
        return rfiRepository.findByIdAndRfiCategoryWithActivities(id, category);
    }


    @Override
    @Transactional(readOnly = true)
    public List<EngineerUserDTO> getEngineersForRfiCategory(
            String rfiCategory,
            String contractId) {

        if (rfiCategory == null || rfiCategory.isBlank()) {
            throw new IllegalArgumentException(
                    "RFI category is required"
            );
        }

        if (contractId == null || contractId.isBlank()) {
            throw new IllegalArgumentException(
                    "Contract ID is required"
            );
        }

        String permissionType;

        if ("WORK".equalsIgnoreCase(rfiCategory.trim())) {

            permissionType = "work";

        } else if ("QUALITY_OR_SAFETY".equalsIgnoreCase(rfiCategory.trim())) {

            permissionType = "quality_or_safety";

        } else if ("MATERIAL".equalsIgnoreCase(rfiCategory.trim())) {

            permissionType = "material";

        } else {
            throw new IllegalArgumentException(
                    "Invalid RFI category: " + rfiCategory
            );
        }

        List<Object[]> users =
                rfiRepository.findRfiVerifyingEngineers(
                        permissionType,
                        contractId.trim()
                );

        return users.stream()
                .map(row -> new EngineerUserDTO(
                        row[0] != null ? row[0].toString() : null,
                        row[1] != null ? row[1].toString() : null,
                        row[2] != null ? row[2].toString() : null
                ))
                .toList();
    }





 // ========================================================
 // Bulk RFI Submit For RFI Required NO
 // and pending RFI from Engineer side
 // ========================================================

 private void processOneRfi(
         Long rfiId,
         BulkSubmissionResult result,
         String userId
 ) {

     Path generatedFile = null;

     String rfiNumber = String.valueOf(rfiId);

     try {

         // ====================================================
         // GET COMPLETE RFI DETAILS
         // ====================================================

         RfiInspectionDetailsDTO details =
                 getRfiInspectionDetails(rfiId);

         if (details == null) {

             result.getFailedRfiNumbers()
                     .add(rfiNumber);

             result.setFailed(
                     result.getFailed() + 1
             );

             return;
         }

         // ====================================================
         // GET ACTUAL RFI NUMBER
         // ====================================================

         if (
                 details.getRfi() != null
                         &&
                 details.getRfi().getRfi_Id() != null
                         &&
                 !details.getRfi()
                                 .getRfi_Id()
                                 .trim()
                                 .isEmpty()
         ) {

             rfiNumber =
                     details.getRfi()
                             .getRfi_Id();
         }

         // ====================================================
         // MANDATORY MEASUREMENT CHECK
         // ====================================================

         List<MeasurementDTO> measurements =
                 details.getMeasurements();

         if (
                 measurements == null
                         ||
                 measurements.isEmpty()
         ) {

             result.setSkippedNoMeasurement(
                     result.getSkippedNoMeasurement() + 1
             );

             System.out.println(
                     "Bulk RFI skipped - measurement missing"
                             + " | RFI ID: " + rfiId
                             + " | RFI No: " + rfiNumber
             );

             return;
         }

      // ====================================================
      // VALIDATE EACH MEASUREMENT
      // ====================================================

      boolean invalidMeasurement = false;

      for (MeasurementDTO measurement : measurements) {

          if (measurement == null) {
              invalidMeasurement = true;
              break;
          }

          // Measurement type is mandatory
          if (
                  measurement.getMeasurementType() == null
                          ||
                  measurement.getMeasurementType().trim().isEmpty()
          ) {

              invalidMeasurement = true;

              System.out.println(
                      "Bulk RFI skipped - measurement type missing"
                              + " | RFI ID: " + rfiId
                              + " | RFI No: " + rfiNumber
              );

              break;
          }

          // Total quantity is mandatory
          if (measurement.getTotalQty() == null) {

              invalidMeasurement = true;

              System.out.println(
                      "Bulk RFI skipped - total quantity missing"
                              + " | RFI ID: " + rfiId
                              + " | RFI No: " + rfiNumber
              );

              break;
          }
      }

      if (invalidMeasurement) {

          result.setSkippedNoMeasurement(
                  result.getSkippedNoMeasurement() + 1
          );

          return;
      }

         // ====================================================
         // GET RFI ENTITY
         // ====================================================

         RFI rfi =
                 rfiRepository.findById(rfiId)
                         .orElseThrow(() ->
                                 new RuntimeException(
                                         "RFI not found with ID: "
                                                 + rfiId
                                 )
                         );

         // ====================================================
         // GENERATE PDF
         // ====================================================

         byte[] pdfBytes =
                 pdfService.generatePdf(details);

         if (
                 pdfBytes == null
                         ||
                 pdfBytes.length == 0
         ) {

             throw new IOException(
                     "Generated PDF is empty"
             );
         }

         // ====================================================
         // CREATE PDF DIRECTORY
         // ====================================================

         File pdfDir =
                 new File(pdfStoragePath);

         if (
                 !pdfDir.exists()
                         &&
                 !pdfDir.mkdirs()
         ) {

             throw new IOException(
                     "Unable to create PDF storage directory"
             );
         }

         // ====================================================
         // GENERATE TXN ID
         // ====================================================

         long timestamp =
                 System.currentTimeMillis();

         int randomSuffix =
                 ThreadLocalRandom.current()
                         .nextInt(0, 1000);

         String txnId =
                 String.valueOf(timestamp)
                         +
                 String.format(
                         "%03d",
                         randomSuffix
                 );

         // ====================================================
         // FILE NAME
         // ====================================================

         String fileName =
                 "signed_engineer_"
                         +
                 txnId
                         +
                 ".pdf";

         generatedFile =
                 new File(
                         pdfDir,
                         fileName
                 ).toPath();

         // ====================================================
         // SAVE PDF
         // ====================================================

         Files.write(
                 generatedFile,
                 pdfBytes
         );

         // ====================================================
         // UPDATE RFI_DATA
         // ====================================================

         int updated =
                 rfiRepository
                         .markNoRfiInspectionDone(
                                 rfiId,
                                 fileName,
                                 txnId
                         );

         if (updated != 1) {

             throw new IOException(
                     "RFI database update failed"
                             + " | RFI ID: " + rfiId
                             + " | RFI No: " + rfiNumber
             );
         }

         // ====================================================
         // UPDATE LATEST ENGINEER INSPECTION
         // ====================================================

         int inspectionUpdated =
                 rfiRepository
                         .updateEngineerWorkStatus(
                                 rfiId
                         );

         if (inspectionUpdated != 1) {

             throw new IOException(
                     "Engineer inspection work_status "
                             + "update failed"
                             + " | RFI ID: " + rfiId
                             + " | RFI No: " + rfiNumber
             );
         }

         // ====================================================
         // ADD P6 ACTIVITY PROGRESS FOR ALL WORK RFI STRUCTURE TYPES
         // ====================================================

         if (rfi.getRfiCategory() == RfiCategory.WORK) {

             List<Long> activityIds = inspectionRepository
                     .addP6ActivityProgress(rfi.getId(), userId);

             if (activityIds != null && !activityIds.isEmpty()) {
                 inspectionRepository
                         .updateP6ActivityCompletedFromProgress(activityIds);
             }
         }

         // ====================================================
         // SUCCESS
         // ====================================================

         result.getSubmittedRfiNumbers()
                 .add(rfiNumber);

         result.setSuccess(
                 result.getSuccess() + 1
         );

     } catch (Exception e) {

         // ====================================================
         // DELETE PDF IF SOMETHING FAILED
         // ====================================================

         if (generatedFile != null) {

             try {

                 Files.deleteIfExists(
                         generatedFile
                 );

             } catch (Exception deleteException) {

                 System.err.println(
                         "Unable to delete generated PDF: "
                                 + generatedFile
                 );

                 deleteException.printStackTrace();
             }
         }

         // ====================================================
         // FAILED
         // ====================================================

         result.getFailedRfiNumbers()
                 .add(rfiNumber);

         result.setFailed(
                 result.getFailed() + 1
         );

         System.err.println(
                 "Bulk RFI processing failed"
                         + " | RFI ID: " + rfiId
                         + " | RFI No: " + rfiNumber
         );

         e.printStackTrace();
     }
 }




 @Override
 @Transactional
 public BulkSubmissionResult processBulkSubmission(String Submitter) {


     BulkSubmissionResult result =
             new BulkSubmissionResult();

     result.setTask(
             "No Rfi Required Existed Data Rfi Bulk Submission"
     );

     // ==========================================
     // FIND ELIGIBLE RFIs
     // ==========================================

     List<Long> rfiIds =
             rfiRepository
                     .findNoRfiRequiredPendingIds();

     if (rfiIds == null) {
         rfiIds = Collections.emptyList();
     }

     result.setTotalFound(
             rfiIds.size()
     );

     // ==========================================
     // PROCESS EACH RFI
     // ==========================================

     for (Long rfiId : rfiIds) {

         processOneRfi(
                 rfiId,
                 result,
                 Submitter
         );
     }

     return result;
 }


 @Override
 public List<UserDTO> getWorkInspectionRepresentatives(String contractId) {
     return rfiRepository.findWorkInspectionRepresentatives(contractId)
             .stream()
             .map(row -> new UserDTO(
                     row[0] != null ? row[0].toString() : null,
                     row[1] != null ? row[1].toString() : null
             ))
             .toList();
 }

 @Override
 public List<UserDTO> getMaterialInspectionRepresentatives(String contractId) {
     return rfiRepository.findMaterialInspectionRepresentatives(contractId)
             .stream()
             .map(row -> new UserDTO(
                     row[0] != null ? row[0].toString() : null,
                     row[1] != null ? row[1].toString() : null
             ))
             .toList();
 }

 @Override
 public List<UserDTO> getQualityOrSafetyInspectionRepresentatives(String contractId) {
     return rfiRepository.findQualityOrSafetyInspectionRepresentatives(contractId)
             .stream()
             .map(row -> new UserDTO(
                     row[0] != null ? row[0].toString() : null,
                     row[1] != null ? row[1].toString() : null
             ))
             .toList();
 }


 private RfiValidatorDTO getDyCeValidatorForReopen(
	        String contractId,
	        String rfiCategory) {

	    if (contractId == null || contractId.isBlank()) {
	        throw new IllegalArgumentException("Contract ID is required.");
	    }

	    if (rfiCategory == null || rfiCategory.isBlank()) {
	        throw new IllegalArgumentException("RFI category is required.");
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
	            rfiValidationRepository.getDyCeValidatorForReopen(
	                    contractId.trim(),
	                    permissionType
	            );

	    if (rows == null || rows.isEmpty()) {
	        return null;
	    }

	    Object[] row = rows.get(0);

	    return new RfiValidatorDTO(
	            row[0] != null ? row[0].toString() : null,
	            row[1] != null ? row[1].toString() : null,
	            row[2] != null ? row[2].toString() : null
	    );
	}


 private static final String VALIDATION_TYPE_DY_CE = "DY_CE";
 private static final String CATEGORY_WORK = "WORK";
 private static final String NOTIFICATION_TYPE_REOPENED = "RFI_REOPENED";

 @Override
 @Transactional
 public String reopenRfi(Long rfiId, String senderUserId, String senderUserName,  String reason) {

	 if (isBlank(reason)) {
		    return "Reopen reason is required.";
		}

		final String reopenReason = reason.trim();

     // 1. Validate input
     if (rfiId == null) {
         return "RFI ID is required.";
     }
     if (isBlank(senderUserId) || isBlank(senderUserName)) {
         return "Sender session information is missing. Please login.";
     }
     final String senderId = senderUserId.trim();
     final String senderName = senderUserName.trim();

     // 2. Fetch RFI
     RFI rfi = rfiRepository.findById(rfiId).orElse(null);
     if (rfi == null) {
         return "RFI not found.";
     }

     // 3. Only closed RFIs can be reopened
     if (rfi.getStatus() != EnumRfiStatus.INSPECTION_DONE) {
         return "Only closed RFIs can be reopened.";
     }

     // 4. Contract and category
     if (isBlank(rfi.getContractId())) {
         return "RFI contract information is missing.";
     }
     if (rfi.getRfiCategory() == null || rfi.getRfiCategory().toString().isBlank()) {
         return "RFI category information is missing.";
     }
     final String contractId = rfi.getContractId().trim();
     final String rfiCategory = rfi.getRfiCategory().toString();
     final boolean isWorkRfi = CATEGORY_WORK.equalsIgnoreCase(rfiCategory);

     // 5. WORK RFIs must have "RFI required" = yes
     if (isWorkRfi) {
         String rfiRequired = rfi.getRfiRequired();
         if (rfiRequired == null || !"yes".equalsIgnoreCase(rfiRequired.trim())) {
             return "WORK RFI required should be yes.";
         }
     }

     // 6. Resolve DY_CE validator for the contract
     RfiValidatorDTO validator;
     try {
         validator = getDyCeValidatorForReopen(contractId, rfiCategory);
     } catch (IllegalArgumentException ex) {
         return ex.getMessage();
     }

     if (validator == null || isBlank(validator.getUserId())) {
         return "No DY_CE validator found for this contract.";
     }

     final String validatorId = validator.getUserId().trim();
     final String validatorName = !isBlank(validator.getUserName())
             ? validator.getUserName().trim()
             : "DY_CE Validator";

     // 7. Reset the previously completed DY_CE validation, since the RFI
     //    is being sent to DY_CE again because of the reopen
     rfiValidationRepository.resetDyCeValidationByRfiId(rfi.getId());

     // 8. Create the new DY_CE validation record
     RfiValidation validation = new RfiValidation();
     validation.setRfi(rfi);
     validation.setSentToUserId(validatorId);
     validation.setSentToUserName(validatorName);
     validation.setValidationType(VALIDATION_TYPE_DY_CE);
     validation.setSentForValidationAt(LocalDateTime.now());
     validation.setIsValidationCompleted(false);
     validation.setEnumValidation(null);

     if (rfi.getRfiValidations() == null) {
         rfi.setRfiValidations(new ArrayList<>());
     }
     rfi.getRfiValidations().add(validation);

     // 9. Update RFI state
     rfi.setStatus(EnumRfiStatus.VALIDATION_PENDING);
     rfi.setIsReopened(true);
     rfi.setIsUnderEnggRectification(false);
     rfi.setReopenedBy(senderId);
     rfi.setReopenReason(reopenReason);

     rfiValidationRepository.save(validation);
     rfiRepository.save(rfi);

     // 10. Remove P6 activity progress for WORK RFIs to avoid duplicate
     //     progress data after the RFI is closed again
     if (isWorkRfi) {
         inspectionRepository.deleteProgressByRfiId(rfi.getId());
     }

     // 11. Send notifications (inline, inside the same transaction)
     Set<String> recipients = buildReopenRecipients(rfi, validatorId);
     sendReopenNotifications(rfi, recipients, validatorId, validatorName, senderId, senderName);

     return "RFI reopened and sent for DY_CE validation successfully.";
 }

 // ---------------------------------------------------------------------
 // Helpers
 // ---------------------------------------------------------------------

 private Set<String> buildReopenRecipients(RFI rfi, String validatorId) {
     Set<String> recipients = new LinkedHashSet<>();

     recipients.add(validatorId);

     if (!isBlank(rfi.getUserIdOfRepresentative())) {
         recipients.add(rfi.getUserIdOfRepresentative().trim());
     }

     if (!isBlank(rfi.getAssignedPersonUserId())) {
         Arrays.stream(rfi.getAssignedPersonUserId().split(","))
                 .map(String::trim)
                 .filter(id -> !id.isEmpty())
                 .forEach(recipients::add);
     }

     return recipients;
 }

 private void sendReopenNotifications(
         RFI rfi,
         Set<String> recipients,
         String validatorId,
         String validatorName,
         String senderId,
         String senderName) {

     try {
         String rfiRefId = String.valueOf(rfi.getId());
         String rfiNumber = !isBlank(rfi.getRfi_Id()) ? rfi.getRfi_Id() : rfiRefId;

         String title = "RFI Reopened";
         String body = "RFI " + rfiNumber + " has been reopened by " + senderName
                 + " and sent to " + validatorName + " for DY_CE validation.";

         for (String recipientId : recipients) {

             String redirectUrl = recipientId.equals(validatorId)
                     ? "/rfi/validation/" + rfiRefId
                     : "/rfi/log/" + rfiRefId;

             Map<String, String> data = new HashMap<>();
             data.put("type", NOTIFICATION_TYPE_REOPENED);
             data.put("referenceId", rfiRefId);
             data.put("referenceType", "RFI");
             data.put("redirectUrl", redirectUrl);
             data.put("validationType", VALIDATION_TYPE_DY_CE);
             data.put("senderUserId", senderId);
             data.put("senderUserName", senderName);
             data.put("validatorUserId", validatorId);
             data.put("validatorUserName", validatorName);

             try {
                 notificationService.notifyUsers(
                         List.of(recipientId),
                         title,
                         body,
                         NOTIFICATION_TYPE_REOPENED,
                         rfiRefId,
                         "RFI",
                         redirectUrl,
                         data);
             } catch (Exception ex) {
                 // One failed recipient should not stop the others
                 ex.printStackTrace();
             }
         }
     } catch (Exception ex) {
         ex.printStackTrace();
     }
 }

 private static boolean isBlank(String value) {
     return value == null || value.isBlank();
 }

 @Override
 @Transactional(readOnly = true)
 public boolean hasReopenAccess(String userId) {
     if (userId == null || userId.isBlank()) {
         return false;
     }
     return userRepository.hasReopenAccess(userId);
 }
 
	@Override
	@Transactional(readOnly = true)
	public List<BillItemSelectorDTO> getBoqItems(String contractId) {

	    if (contractId == null || contractId.isBlank()) {
	        return Collections.emptyList();
	    }

	    List<BillItemDTO> rows =
	            rfiRepository.findBoqItemsByContractId(contractId.trim());

	    // Keeps schedules in the order they first appear.
	    Map<String, BillItemSelectorDTO> schedules = new LinkedHashMap<>();

	    for (BillItemDTO row : rows) {

	        String scheduleName =
	                row.getScheduleName() == null || row.getScheduleName().isBlank()
	                        ? "Other Items"
	                        : row.getScheduleName().trim();

	        BillItemSelectorDTO schedule = schedules.get(scheduleName);

	        if (schedule == null) {
	            schedule = new BillItemSelectorDTO();
	            schedule.setId(
	                    row.getScheduleId() != null
	                            ? "schedule-" + row.getScheduleId()
	                            : "schedule-n" + (schedules.size() + 1)
	            );
	            schedule.setName(scheduleName);
	            schedules.put(scheduleName, schedule);
	        }

	        BillItemSelectorDTO.Item item = new BillItemSelectorDTO.Item();
	        item.setId(String.valueOf(row.getItemId()));
	        item.setSerialNo(
	                row.getSerialNo() == null
	                        ? ""
	                        : String.format("%02d", row.getSerialNo())
	        );
	        item.setDescription(row.getDescription());
	        item.setCode(row.getCode().trim());
	        item.setQuantity(row.getQuantity());
	        item.setUnit(row.getUnit());

	        schedule.getItems().add(item);
	    }

	    return new java.util.ArrayList<>(schedules.values());
	}




}
