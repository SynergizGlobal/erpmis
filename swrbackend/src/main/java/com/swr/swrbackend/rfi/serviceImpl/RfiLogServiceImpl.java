package com.swr.swrbackend.rfi.serviceImpl;

import java.io.File;
import java.io.FileNotFoundException;
import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import com.swr.swrbackend.rfi.dto.AttachmentFileDTO;
import com.swr.swrbackend.rfi.dto.ChecklistItemDTO;
import com.swr.swrbackend.rfi.dto.ChecklistTableDataDTO;
import com.swr.swrbackend.rfi.dto.ChecklistsDTO;
import com.swr.swrbackend.rfi.dto.ContractDropdownDTO;
import com.swr.swrbackend.rfi.dto.ContractFilterDto;
import com.swr.swrbackend.rfi.dto.EnclosureDTO;
import com.swr.swrbackend.rfi.dto.ItemFilterDto;
import com.swr.swrbackend.rfi.dto.MaterialFilterDto;
import com.swr.swrbackend.rfi.dto.MaterialInspectionDetailsDTO;
import com.swr.swrbackend.rfi.dto.MeasurementDTO;
import com.swr.swrbackend.rfi.dto.ProjectFilterDto;
import com.swr.swrbackend.rfi.dto.QualitySafetyFilterDto;
import com.swr.swrbackend.rfi.dto.RfiCategoryFilterDto;
import com.swr.swrbackend.rfi.dto.RfiCategoryPermissionDto;
import com.swr.swrbackend.rfi.dto.RfiDetailsLogDTO;
import com.swr.swrbackend.rfi.dto.RfiLogDTO;
import com.swr.swrbackend.rfi.dto.RfiLogFilterRequestDto;
import com.swr.swrbackend.rfi.dto.RfiLogWrappedDTO;
import com.swr.swrbackend.rfi.dto.RfiValidationHistoryDTO;
import com.swr.swrbackend.rfi.dto.StructureFilterDto;
import com.swr.swrbackend.rfi.dto.StructureTypeFilterDto;
import com.swr.swrbackend.rfi.dto.WorkInspectionDetailsDTO;
import com.swr.swrbackend.rfi.repository.ChecklistDescriptionRepository;
import com.swr.swrbackend.rfi.repository.MeasurementsRepository;
import com.swr.swrbackend.rfi.repository.RFIEnclosureRepository;
import com.swr.swrbackend.rfi.repository.RFIRepository;
import com.swr.swrbackend.rfi.repository.RfiContractRepository;
import com.swr.swrbackend.rfi.repository.RfiContractorRepository;
import com.swr.swrbackend.rfi.repository.RfiSwrUserRepository;
import com.swr.swrbackend.rfi.repository.RfiValidationRepository;
import com.swr.swrbackend.rfi.service.InspectionService;
import com.swr.swrbackend.rfi.service.RFIService;
import com.swr.swrbackend.rfi.service.RfiLogService;

import lombok.RequiredArgsConstructor;



@Service
@RequiredArgsConstructor
public class RfiLogServiceImpl implements RfiLogService {

	private final RFIRepository rfiRepository;
	private final ChecklistDescriptionRepository checklistDescriptionRepository;
	private final RFIEnclosureRepository enclosureRepository;
	private final MeasurementsRepository measurementsRepository;
	private final RfiSwrUserRepository userRepository;
	private final InspectionService inspService;
	private final RfiContractRepository contractRepository;
	private final RfiContractorRepository contractorRepo;
	private final RFIService rfiService;
	private final RfiValidationRepository rfiValidationRepository;

	   @Value("${rfi.pdf.storage-path}")
	    private String pdfStoragePath;
	   
	   
	public List<String> getAllowedContractsforContractor(String userId) {

		if (userId == null) {
			return Collections.emptyList();
		}

		String contractorId = contractorRepo.findContractorIdByUserId(userId);
		System.out.println("Resolved contractorId for user " + userId + ": " + contractorId);

		List<ContractDropdownDTO> allowedContracts = rfiService.getAllowedContractsForUser(userId, contractorId);

		return allowedContracts.stream().map(ContractDropdownDTO::getContractIdFk).toList();
	}




	private String getRfiLogAccessType(
	        RfiLogFilterRequestDto request) {

	    if (request == null
	            || request.getUserId() == null
	            || request.getUserId().isBlank()) {
	        return "NO_ACCESS";
	    }

	    String userId = request.getUserId().trim();
	    String role = request.getUserRole();
	    String userType = request.getUserType();
	    String department = request.getDepartment();

	    // Admin access
	    if ("IT Admin".equalsIgnoreCase(role)
	            || "Data Admin".equalsIgnoreCase(role)
	            || "Super User".equalsIgnoreCase(role)) {
	        return "ADMIN";
	    }

	    // Aggregate permissions across all RFI categories
	    RfiCategoryPermissionDto permissions =
	            rfiRepository.findInspectionPagePermissions(userId);

	    if (permissions == null) {
	        return "NO_ACCESS";
	    }

	    boolean canCreate = permissions.isCanCreate();
	    boolean canInspect = permissions.isCanInspect();
	    boolean canVerify = permissions.isCanVerify();
	    boolean canValidate = permissions.isCanValidate();
	    boolean canView = permissions.isCanView();

	    // No permissions in any RFI category
	    if (!canCreate
	            && !canInspect
	            && !canVerify
	            && !canValidate
	            && !canView) {
	        return "NO_ACCESS";
	    }

	    // Determine access type using permission priority
	    if (canCreate) {
	        return "CONTRACTOR";
	    }

	    if (canInspect) {
	        return "REPRESENTATIVE";
	    }

	    if (canVerify) {
	        return "ENGINEER";
	    }

	    if (canValidate) {
	        return "DYHOD";
	    }

	    // View-only permission
	    if (canView) {

	        if ("DyHOD".equalsIgnoreCase(userType)) {
	            return "DYHOD";
	        }

	        if ("Contractor".equalsIgnoreCase(role)) {
	            return "CONTRACTOR";
	        }

	        if ("Engg".equalsIgnoreCase(department)) {
	            return "ENGINEER";
	        }

	        if ("Contractor Rep".equalsIgnoreCase(userType)) {
	            return "REPRESENTATIVE";
	        }

	        return "CREATED_BY";
	    }

	    return "NO_ACCESS";
	}


	private List<String> getRfiLogContracts(
	        RfiLogFilterRequestDto request) {

	    if (!"CONTRACTOR".equals(
	            getRfiLogAccessType(request))) {

	        return Collections.emptyList();
	    }

	    List<String> contracts =
	            getAllowedContractsforContractor(
	                    request.getUserId()
	            );

	    return contracts != null
	            ? contracts
	            : Collections.emptyList();
	}



	
	private void normalizeRfiLogFilter(

	        RfiLogFilterRequestDto request) {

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

	    if (request.getQualityOrSafetyId() != null

	            && request.getQualityOrSafetyId() <= 0) {

	        request.setQualityOrSafetyId(null);

	    }

	}

	private String getRfiLogCategory(

	        RfiLogFilterRequestDto request) {

	    return request.getRfiCategory() != null

	            ? request.getRfiCategory().name()

	            : null;

	}

	private String getRfiLogFilterStatus(RfiLogFilterRequestDto request) {
    if (request.getFilterStatus() == null || request.getFilterStatus().isEmpty()) {
        return null;
    }

    return request.getFilterStatus().stream()
            .filter(Objects::nonNull)
            .map(String::trim)
            .filter(value -> !value.isEmpty())
            .collect(Collectors.joining(","));
}


	
//	@Override
//	public List<RfiLogDTO> listFilteredRfiLog(RfiLogFilterRequestDto request) {
//
//	    /*
//	     * ============================
//	     * NORMALIZE FILTERS
//	     * ============================
//	     */
//	    String projectId =
//	            request.getProjectId() != null
//	                    && !request.getProjectId().trim().isEmpty()
//	                    ? request.getProjectId().trim()
//	                    : null;
//
//	    String contractId =
//	            request.getContractId() != null
//	                    && !request.getContractId().trim().isEmpty()
//	                    ? request.getContractId().trim()
//	                    : null;
//
//	    String structureType =
//	            request.getStructureType() != null
//	                    && !request.getStructureType().trim().isEmpty()
//	                    ? request.getStructureType().trim()
//	                    : null;
//
//	    String materialId =
//	            request.getMaterialId() != null
//	                    && !request.getMaterialId().trim().isEmpty()
//	                    ? request.getMaterialId().trim()
//	                    : null;
//
//	    Integer structureId = request.getStructureId();
//	    Integer itemId = request.getItemId();
//
//	    /*
//	     * ============================
//	     * QUALITY / SAFETY ID
//	     * ============================
//	     *
//	     * This is the ID from the rfi_description table.
//	     *
//	     * Example:
//	     * Quality -> id = 10
//	     * Safety  -> id = 15
//	     *
//	     * rfi_data.rfi_description may contain:
//	     * 1,10,20
//	     */
//	    Integer qualityOrSafetyId = request.getQualityOrSafetyId();
//
//	    /*
//	     * ============================
//	     * RFI CATEGORY
//	     * ============================
//	     */
//	    String rfiCategory =
//	            request.getRfiCategory() != null
//	                    ? request.getRfiCategory().name()
//	                    : null;
//
//	    /*
//	     * ============================
//	     * ACCESS TYPE
//	     * ============================
//	     */
//	    String userRole = request.getUserRole();
//	    String userType = request.getUserType();
//	    String department = request.getDepartment();
//
//	    String accessType;
//
//	    /*
//	     * ============================
//	     * FILTER STATUS
//	     * ============================
//	     *
//	     * Repository expects a
//	     * comma-separated String.
//	     *
//	     * Examples:
//	     * APPROVED
//	     * APPROVED,REJECTED
//	     */
//	    String filterStatus = null;
//
//	    if (request.getFilterStatus() != null
//	            && !request.getFilterStatus().isEmpty()) {
//
//	        filterStatus = request.getFilterStatus()
//	                .stream()
//	                .filter(Objects::nonNull)
//	                .map(String::trim)
//	                .filter(value -> !value.isEmpty())
//	                .collect(Collectors.joining(","));
//	    }
//
//	    /*
//	     * ============================
//	     * DETERMINE ACCESS TYPE
//	     * ============================
//	     */
//	    if ("IT Admin".equalsIgnoreCase(userRole)
//	            || "Super User".equalsIgnoreCase(userRole)
//	            || "Data Admin".equalsIgnoreCase(userRole)) {
//
//	        accessType = "ADMIN";
//
//	    } else if ("DyHOD".equalsIgnoreCase(userType)) {
//
//	        accessType = "DYHOD";
//
//	    } else if ("Contractor".equalsIgnoreCase(userRole)) {
//
//	        accessType = "CONTRACTOR";
//
//	    } else if ("Engg".equalsIgnoreCase(department)) {
//
//	        accessType = "ENGINEER";
//
//	    } else if ("Regular User".equalsIgnoreCase(userRole)) {
//
//	        accessType = "REPRESENTATIVE";
//
//	    } else {
//
//	        accessType = "CREATED_BY";
//	    }
//
//	    /*
//	     * ============================
//	     * CONTRACTOR CONTRACTS
//	     * ============================
//	     */
//	    List<String> contracts;
//
//	    if ("CONTRACTOR".equals(accessType)) {
//
//	        contracts = getAllowedContractsforContractor(
//	                request.getUserId()
//	        );
//
//	        if (contracts == null || contracts.isEmpty()) {
//	            return Collections.emptyList();
//	        }
//
//	    } else {
//
//	        /*
//	         * Never send an empty IN () list to PostgreSQL.
//	         */
//	        contracts = Collections.singletonList(
//	                "__NO_CONTRACT__"
//	        );
//	    }
//
//	    /*
//	     * ============================
//	     * DEBUG
//	     * ============================
//	     */
//	    System.out.println("========== RFI LOG FILTER ==========");
//	    System.out.println("Access Type        : " + accessType);
//	    System.out.println("User ID            : " + request.getUserId());
//	    System.out.println("Project ID         : " + projectId);
//	    System.out.println("Contract ID        : " + contractId);
//	    System.out.println("Structure ID       : " + structureId);
//	    System.out.println("Structure Type     : " + structureType);
//	    System.out.println("Item ID            : " + itemId);
//	    System.out.println("Material ID        : " + materialId);
//	    System.out.println("RFI Category       : " + rfiCategory);
//	    System.out.println("Quality/Safety ID   : " + qualityOrSafetyId);
//	    System.out.println("Filter Status      : " + filterStatus);
//	    System.out.println("Contracts          : " + contracts);
//	    System.out.println("=====================================");
//
//	    /*
//	     * ============================
//	     * SINGLE REPOSITORY QUERY
//	     * ============================
//	     */
//	    return rfiRepository.findFilteredRfiLogs(
//	            accessType,
//	            request.getUserId(),
//	            contracts,
//	            projectId,
//	            contractId,
//	            structureId,
//	            structureType,
//	            itemId,
//	            materialId,
//	            rfiCategory,
//	            qualityOrSafetyId,
//	            filterStatus
//	    );
//	}
	
	
	
	
	
	
	
	
	
	
	
	
	
	@Override
	public List<RfiLogDTO> listFilteredRfiLog(
	        RfiLogFilterRequestDto request) {

	    if (request == null || request.getUserId() == null
	            || request.getUserId().isBlank()) {
	        return Collections.emptyList();
	    }

	    // ============================
	    // NORMALIZE FILTERS
	    // ============================

	    String projectId =
	            request.getProjectId() != null
	                    && !request.getProjectId().trim().isEmpty()
	                    ? request.getProjectId().trim()
	                    : null;

	    String contractId =
	            request.getContractId() != null
	                    && !request.getContractId().trim().isEmpty()
	                    ? request.getContractId().trim()
	                    : null;

	    String structureType =
	            request.getStructureType() != null
	                    && !request.getStructureType().trim().isEmpty()
	                    ? request.getStructureType().trim()
	                    : null;

	    String materialId =
	            request.getMaterialId() != null
	                    && !request.getMaterialId().trim().isEmpty()
	                    ? request.getMaterialId().trim()
	                    : null;

	    Integer structureId = request.getStructureId();
	    Integer itemId = request.getItemId();
	    Integer qualityOrSafetyId = request.getQualityOrSafetyId();

	    String rfiCategory =
	            request.getRfiCategory() != null
	                    ? request.getRfiCategory().name()
	                    : null;

	    // ============================
	    // FILTER STATUS
	    // ============================

	    String filterStatus = null;

	    if (request.getFilterStatus() != null
	            && !request.getFilterStatus().isEmpty()) {

	        filterStatus = request.getFilterStatus()
	                .stream()
	                .filter(Objects::nonNull)
	                .map(String::trim)
	                .filter(value -> !value.isEmpty())
	                .collect(Collectors.joining(","));

	        if (filterStatus.isEmpty()) {
	            filterStatus = null;
	        }
	    }

	    // ============================
	    // ACCESS TYPE
	    // ============================

	    String userId = request.getUserId().trim();
	    String userRole = request.getUserRole();
	    String userType = request.getUserType();
	    String department = request.getDepartment();

	    String accessType;

	    boolean isAdmin =
	            "IT Admin".equalsIgnoreCase(userRole)
	            || "Super User".equalsIgnoreCase(userRole)
	            || "Data Admin".equalsIgnoreCase(userRole);

	    if (isAdmin) {

	        accessType = "ADMIN";

	    } else {

	        // Aggregate permissions across WORK, MATERIAL and QUALITY
	        RfiCategoryPermissionDto permissions =
	                rfiRepository.findInspectionPagePermissions(userId);

	        if (permissions == null) {
	            return Collections.emptyList();
	        }

	        boolean canCreate = permissions.isCanCreate();
	        boolean canInspect = permissions.isCanInspect();
	        boolean canVerify = permissions.isCanVerify();
	        boolean canValidate = permissions.isCanValidate();
	        boolean canView = permissions.isCanView();

	        // No permission in any RFI category
	        if (!canCreate
	                && !canInspect
	                && !canVerify
	                && !canValidate
	                && !canView) {
	            return Collections.emptyList();
	        }

	        // Apply the same permission priority as the other filters
	        if (canCreate) {

	            accessType = "CONTRACTOR";

	        } else if (canInspect) {

	            accessType = "REPRESENTATIVE";

	        } else if (canVerify) {

	            accessType = "ENGINEER";

	        } else if (canValidate) {

	            accessType = "DYHOD";

	        } else {

	            // View-only access
	            if ("DyHOD".equalsIgnoreCase(userType)) {

	                accessType = "DYHOD";

	            } else if ("Contractor".equalsIgnoreCase(userRole)) {

	                accessType = "CONTRACTOR";

	            } else if ("Engg".equalsIgnoreCase(department)) {

	                accessType = "ENGINEER";

	            } else if ("Contractor Rep".equalsIgnoreCase(userType)) {

	                accessType = "REPRESENTATIVE";

	            } else {

	                accessType = "CREATED_BY";
	            }
	        }
	    }

	    // ============================
	    // CONTRACTOR CONTRACTS
	    // ============================

	    List<String> contracts;

	    if ("CONTRACTOR".equals(accessType)) {

	        contracts = getAllowedContractsforContractor(userId);

	        if (contracts == null || contracts.isEmpty()) {
	            return Collections.emptyList();
	        }

	    } else {

	        // Avoid an empty IN (:contracts) list
	        contracts = Collections.singletonList("__NO_CONTRACT__");
	    }

	    // ============================
	    // DEBUG
	    // ============================

	    System.out.println("========== RFI LOG FILTER ==========");
	    System.out.println("Access Type         : " + accessType);
	    System.out.println("User ID             : " + userId);
	    System.out.println("Project ID          : " + projectId);
	    System.out.println("Contract ID         : " + contractId);
	    System.out.println("Structure ID        : " + structureId);
	    System.out.println("Structure Type      : " + structureType);
	    System.out.println("Item ID             : " + itemId);
	    System.out.println("Material ID         : " + materialId);
	    System.out.println("RFI Category        : " + rfiCategory);
	    System.out.println("Quality/Safety ID   : " + qualityOrSafetyId);
	    System.out.println("Filter Status       : " + filterStatus);
	    System.out.println("Contracts           : " + contracts);
	    System.out.println("====================================");

	    // ============================
	    // REPOSITORY QUERY
	    // ============================

	    return rfiRepository.findFilteredRfiLogs(
	            accessType,
	            userId,
	            contracts,
	            projectId,
	            contractId,
	            structureId,
	            structureType,
	            itemId,
	            materialId,
	            rfiCategory,
	            qualityOrSafetyId,
	            filterStatus
	    );
	}
	
	
	

	// ============================================================

	// RFI CATEGORY FILTER

	// ============================================================

	@Override

	public List<RfiCategoryFilterDto> getRfiCategoryFilter(

	        RfiLogFilterRequestDto request) {

	    normalizeRfiLogFilter(request);

	    String filterStatus = getRfiLogFilterStatus(request);

	    String accessType =

	            getRfiLogAccessType(request);

	    List<String> contracts =

	            getRfiLogContracts(request);

	    return rfiRepository.getRfiLogCategories(

	            accessType,

	            request.getUserId(),

	            contracts,

	            request.getProjectId(),

	            request.getContractId(),

	            request.getStructureType(),

	            request.getStructureId(),

	            request.getItemId(),

	            request.getMaterialId(),

	            request.getQualityOrSafetyId(),

	            filterStatus

	    );

	}

	// ============================================================

	// PROJECT FILTER

	// ============================================================

	@Override

	public List<ProjectFilterDto> getProjectsFilter(

	        RfiLogFilterRequestDto request) {

	    normalizeRfiLogFilter(request);

	    String filterStatus = getRfiLogFilterStatus(request);

	    String accessType =

	            getRfiLogAccessType(request);

	    List<String> contracts =

	            getRfiLogContracts(request);

	    String rfiCategory =

	            getRfiLogCategory(request);

	    return rfiRepository.getRfiLogProjects(

	            accessType,

	            request.getUserId(),

	            contracts,

	            request.getContractId(),

	            rfiCategory,

	            request.getStructureType(),

	            request.getStructureId(),

	            request.getItemId(),

	            request.getMaterialId(),

	            request.getQualityOrSafetyId(),

	            filterStatus

	    );

	}

	// ============================================================

	// CONTRACT FILTER

	// ============================================================

	@Override

	public List<ContractFilterDto> getContractsFilter(

	        RfiLogFilterRequestDto request) {

	    normalizeRfiLogFilter(request);

	    String filterStatus = getRfiLogFilterStatus(request);

	    String accessType =

	            getRfiLogAccessType(request);

	    List<String> contracts =

	            getRfiLogContracts(request);

	    String rfiCategory =

	            getRfiLogCategory(request);

	    return rfiRepository.getRfiLogContracts(

	            accessType,

	            request.getUserId(),

	            contracts,

	            request.getProjectId(),

	            rfiCategory,

	            request.getStructureType(),

	            request.getStructureId(),

	            request.getItemId(),

	            request.getMaterialId(),

	            request.getQualityOrSafetyId(),

	            filterStatus

	    );

	}

	// ============================================================

	// STRUCTURE TYPE FILTER

	// ============================================================

	@Override

	public List<StructureTypeFilterDto> getStructureTypesFilter(

	        RfiLogFilterRequestDto request) {

	    normalizeRfiLogFilter(request);

	    String filterStatus = getRfiLogFilterStatus(request);

	    String accessType =

	            getRfiLogAccessType(request);

	    List<String> contracts =

	            getRfiLogContracts(request);

	    String rfiCategory =

	            getRfiLogCategory(request);

	    return rfiRepository.getRfiLogStructureTypes(

	            accessType,

	            request.getUserId(),

	            contracts,

	            request.getProjectId(),

	            request.getContractId(),

	            request.getStructureId(),

	            rfiCategory,

	            request.getItemId(),

	            request.getMaterialId(),

	            request.getQualityOrSafetyId(),

	            filterStatus

	    );

	}

	// ============================================================

	// STRUCTURE FILTER

	// ============================================================

	@Override

	public List<StructureFilterDto> getStructuresFilter(

	        RfiLogFilterRequestDto request) {

	    normalizeRfiLogFilter(request);

	    String filterStatus = getRfiLogFilterStatus(request);

	    String accessType =

	            getRfiLogAccessType(request);

	    List<String> contracts =

	            getRfiLogContracts(request);

	    String rfiCategory =

	            getRfiLogCategory(request);

	    return rfiRepository.getRfiLogStructures(

	            accessType,

	            request.getUserId(),

	            contracts,

	            request.getProjectId(),

	            request.getContractId(),

	            request.getStructureType(),

	            rfiCategory,

	            request.getItemId(),

	            request.getMaterialId(),

	            request.getQualityOrSafetyId(),

	            filterStatus

	    );

	}

	// ============================================================

	// MATERIAL FILTER

	// ============================================================

	@Override

	public List<MaterialFilterDto> getMaterialsFilter(

	        RfiLogFilterRequestDto request) {

	    normalizeRfiLogFilter(request);

	    String filterStatus = getRfiLogFilterStatus(request);

	    String accessType =

	            getRfiLogAccessType(request);

	    List<String> contracts =

	            getRfiLogContracts(request);

	    String rfiCategory =

	            getRfiLogCategory(request);

	    return rfiRepository.getRfiLogMaterials(

	            accessType,

	            request.getUserId(),

	            contracts,

	            request.getProjectId(),

	            request.getContractId(),

	            request.getStructureType(),

	            request.getStructureId(),

	            request.getItemId(),

	            rfiCategory,

	            request.getQualityOrSafetyId(),

	            filterStatus

	    );

	}

	// ============================================================

	// ITEM FILTER

	// ============================================================

	@Override

	public List<ItemFilterDto> getItemsFilter(

	        RfiLogFilterRequestDto request) {

	    normalizeRfiLogFilter(request);

	    String filterStatus = getRfiLogFilterStatus(request);

	    String accessType =

	            getRfiLogAccessType(request);

	    List<String> contracts =

	            getRfiLogContracts(request);

	    String rfiCategory =

	            getRfiLogCategory(request);

	    return rfiRepository.getRfiLogItems(

	            accessType,

	            request.getUserId(),

	            contracts,

	            request.getProjectId(),

	            request.getContractId(),

	            request.getStructureType(),

	            request.getStructureId(),

	            request.getMaterialId(),

	            rfiCategory,

	            request.getQualityOrSafetyId(),

	            filterStatus

	    );

	}

	// ============================================================

	// QUALITY / SAFETY FILTER

	// ============================================================

	@Override

	public List<QualitySafetyFilterDto> getQualitySafetyFilter(

	        RfiLogFilterRequestDto request) {

	    normalizeRfiLogFilter(request);

	    String filterStatus = getRfiLogFilterStatus(request);

	    String accessType =

	            getRfiLogAccessType(request);

	    List<String> contracts =

	            getRfiLogContracts(request);

	    String rfiCategory =

	            getRfiLogCategory(request);

	    return rfiRepository.getRfiLogQualitySafetyFilter(

	            accessType,

	            request.getUserId(),

	            contracts,

	            request.getProjectId(),

	            request.getContractId(),

	            request.getStructureType(),

	            request.getStructureId(),

	            request.getItemId(),

	            request.getMaterialId(),

	            rfiCategory,

	            filterStatus
	    );

	}

	
	
	
	
	
	private List<AttachmentFileDTO> parseAttachmentData(String attachmentData) {
	    if (attachmentData == null || attachmentData.trim().isEmpty()) {
	        return new ArrayList<>();
	    }

	    List<AttachmentFileDTO> list = new ArrayList<>();

	    String[] items = attachmentData.split("\\|\\|"); // split ||

	    for (String item : items) {
	        if (item == null || item.trim().isEmpty()) continue;

	        item = item.replace("##", "");

	        String[] parts = item.split("::", 2);
	        String fileName = parts.length > 0 ? parts[0].trim() : "";
	        String desc = parts.length > 1 ? parts[1].trim() : "";

	        list.add(new AttachmentFileDTO(fileName, desc));
	    }

	    return list;
	}


	@Override
	public RfiLogWrappedDTO getRfiDetails(Long rfiId) {

	    List<RfiDetailsLogDTO> reportList = rfiRepository.getRfiReportDetailsRfiLog(rfiId);

	    String contractor = reportList.get(0).getContractor();
	    
	    String rfiCategory = reportList.get(0).getRfiCategory();

	    Optional<String> companyName =
	            contractRepository.findContractCompanyNameByCreatedUser(contractor);

	    contractor = companyName.isPresent()
	            ? contractor + " - " + companyName.get()
	            : contractor;
	    reportList.get(0).setContractor(contractor);

	    RfiDetailsLogDTO report = reportList.isEmpty() ? null : reportList.get(0);

	    if (report != null) {
	        String data = report.getAttachmentData();
	        report.setAttachments(parseAttachmentData(data));
	        report.setAttachmentData("");
	    }

	    List<MeasurementDTO> measurementDetails =
	            Optional.ofNullable(measurementsRepository.findMeasurementByRfiId(rfiId)).orElse(Collections.emptyList());
	    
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
	    
	    

	    if (report != null && report.getDyHodUserId() != null) {
	        String DyHodUserName = userRepository.findUserNameByUserId(report.getDyHodUserId());
	        report.setDyHodUserName(DyHodUserName);
	    }

	    // Checklist Data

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

	    // Getting Enclosures

	    List<EnclosureDTO> enclosures =
	            enclosureRepository.findEnclosuresByRfiId(rfiId);
	    
	    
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

	    return new RfiLogWrappedDTO(report, checklist, enclosures, measurementDetails,materialDetails,
	            workDetails,validationList);
	}

	
	@Override
	public File getSignedPdfByTxnId(String txnId) throws FileNotFoundException {

	    File pdfDir = new File(pdfStoragePath);

	    Map<String, String> res = inspService.getFileNameAndEsignStatus(txnId);

	    String status = res.get("e_sign_status");
	    String dbFilePath = res.get("e_signed_file_path");

	    File contractorPdf = new File(pdfDir, "signed_" + txnId + ".pdf");

	    if ("ENGG_SUCCESS".equalsIgnoreCase(status) && dbFilePath != null) {
	        File engineerPdf = new File(pdfDir, dbFilePath);

	        if (engineerPdf.exists()) {
	            return engineerPdf;
	        }
	    }
	    if (contractorPdf.exists()) {
	        return contractorPdf;
	    }

	    throw new FileNotFoundException(
	        "No PDF found for txnId: " + txnId + " in " + pdfStoragePath);
	}



}
