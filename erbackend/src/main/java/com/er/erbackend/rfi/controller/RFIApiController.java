package com.er.erbackend.rfi.controller;

import java.io.File;
import java.io.FileWriter;
import java.util.Arrays;
import java.util.Collections;
import java.util.Date;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.SessionAttribute;

import com.er.erbackend.entity.User;
import com.er.erbackend.rfi.constants.EnumRfiStatus;
import com.er.erbackend.rfi.dto.AssignPersonDTO;
import com.er.erbackend.rfi.dto.BulkSubmissionResult;
import com.er.erbackend.rfi.dto.ContractDesignationEngineersDTO;
import com.er.erbackend.rfi.dto.ContractDropdownDTO;
import com.er.erbackend.rfi.dto.ContractFilterDto;
import com.er.erbackend.rfi.dto.ContractInfoProjection;
import com.er.erbackend.rfi.dto.EngineerUserDTO;
import com.er.erbackend.rfi.dto.MaterialFilterDto;
import com.er.erbackend.rfi.dto.PmisP6ActivityDTO;
import com.er.erbackend.rfi.dto.ProjectDTO;
import com.er.erbackend.rfi.dto.ProjectFilterDto;
import com.er.erbackend.rfi.dto.QualitySafetyFilterDto;
import com.er.erbackend.rfi.dto.RFI_DTO;
import com.er.erbackend.rfi.dto.RfiCategoryPermissionDto;
import com.er.erbackend.rfi.dto.RfiDescriptionDTO;
import com.er.erbackend.rfi.dto.RfiFilterRequestDto;
import com.er.erbackend.rfi.dto.RfiHomeAccessDto;
import com.er.erbackend.rfi.dto.RfiInspectionDetailsDTO;
import com.er.erbackend.rfi.dto.RfiListDTO;
import com.er.erbackend.rfi.dto.RfiMenuAccessDto;
import com.er.erbackend.rfi.dto.StructureFilterDto;
import com.er.erbackend.rfi.dto.StructureTypeFilterDto;
import com.er.erbackend.rfi.dto.TestFilterDto;
import com.er.erbackend.rfi.entity.RFI;
import com.er.erbackend.rfi.repository.RFIRepository;
import com.er.erbackend.rfi.repository.RfiContractorRepository;
import com.er.erbackend.rfi.repository.RfiLoginRepository;
import com.er.erbackend.rfi.service.LoginService;
import com.er.erbackend.rfi.service.RFIEnclosureService;
import com.er.erbackend.rfi.service.RFIService;
import com.er.erbackend.service.NotificationService;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import lombok.RequiredArgsConstructor;


@CrossOrigin(origins = "https://localhost:3000")
@RestController
@RequestMapping("/rfi")
@RequiredArgsConstructor
public class RFIApiController {

	private final RFIService rfiService;

	private final RFIRepository rfiRepository;

	private final RfiContractorRepository contractorRepo;
			
	private final RfiLoginRepository loginRepo;
	
	private final LoginService loginService;
	
	private final RFIEnclosureService rfiEnclosureService;	
	
	private final NotificationService notificationService;
	

	private static final Logger logger = LoggerFactory.getLogger(RFIApiController.class);
	
	
	
	
	
	
	
	@GetMapping("/menu-access")
	public ResponseEntity<RfiMenuAccessDto> getRfiMenuAccess(
	        @RequestParam String userRole,
	        @RequestParam String userType,
	        @RequestParam String userId) {

	    RfiMenuAccessDto access =
	            rfiService.getRfiMenuAccess(
	                    userRole,
	                    userType,
	                    userId
	            );

	    return ResponseEntity.ok(access);
	}
	
	
	// Home Page Card Access Api
	
	@GetMapping("/home-access")
	public ResponseEntity<?> getRfiHomeAccess(
	        HttpSession session) {

	    Object userIdObject = session.getAttribute("userId");

	    if (userIdObject == null) {
	        return ResponseEntity
	                .status(HttpStatus.UNAUTHORIZED)
	                .body(Map.of(
	                        "message", "User session expired"
	                ));
	    }

	    String userId = userIdObject.toString();

	    String userRole = Objects.toString(
	            session.getAttribute("userRole"), ""
	    );

	    String userType = Objects.toString(
	            session.getAttribute("userType"), ""
	    );

	    RfiHomeAccessDto access =
	            rfiService.getRfiHomeAccess(
	                    userRole,
	                    userType,
	                    userId
	            );

	    return ResponseEntity.ok(access);
	}
	
	

	@PostMapping("/create")
	public ResponseEntity<String> createRFI(@RequestBody RFI_DTO dto, HttpSession session) {
		String userName = (String) session.getAttribute("userName");
		String userId = (String) session.getAttribute("userId");
		String emailId = (String) session.getAttribute("emailId");

		if (userName == null) {
			return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("Session expired. Please log in again.");
		}

		RFI saved = rfiService.createRFI(dto, userName, userId, emailId);
		return ResponseEntity.ok("RFI " + saved.getRfi_Id() + " created successfully!");
	}

	@GetMapping("/allowedContracts")
	public ResponseEntity<List<ContractDropdownDTO>> getAllowedContracts(
			@SessionAttribute(name = "userId", required = false) String userId, HttpSession session) {

		System.out.println("Session ID: " + session.getId());
		System.out.println("User ID from session: " + userId);
		if (userId == null) {
			return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
		}

		String contractorId = contractorRepo.findContractorIdByUserId(userId);
		System.out.println("Resolved contractorId for user " + userId + ": " + contractorId);

		List<ContractDropdownDTO> allowedContracts = rfiService.getAllowedContractsForUser(userId, contractorId);
		return ResponseEntity.ok(allowedContracts);
	}

	@GetMapping("/projectNames")
	public List<ProjectDTO> getAllProjectNames(HttpSession session) {
		
		String userDepartment = (String) session.getAttribute("departmentFk");
		String userId = (String) session.getAttribute("userId");
		
		String contractorId = contractorRepo.findContractorIdByUserId(userId);

		
		return rfiService.getProjects(userId, contractorId, userDepartment);
		
		
	}
	
	@GetMapping("/contractNames")
	public List<ContractInfoProjection> getContractNamesByWorkId(
			@RequestParam(name = "projectId", required = false) String projectId) {
		return rfiService.getContractShortNamesByWorkId(projectId);
	}	


	@GetMapping("/contractorRepresentatives")
	public List<ContractInfoProjection> getContractorRepresentatives() {
		return rfiService.getContractorRepresentatives();
	}

	@GetMapping("/structureType")
	public List<String> getStructureTypeByContractId(
			@RequestParam(name = "contractId", required = false) String contractId) {
		return rfiService.getStructureTypeByContractId(contractId);
	}
	@GetMapping("/api/enclosures")
	public ResponseEntity<?> getEnclosures(
	        @RequestParam String rfiCategory,
	        @RequestParam List<String> rfiDescription) {

	    return ResponseEntity.ok(
	        rfiEnclosureService.getRfiEnclosures(rfiCategory, rfiDescription)
	    );
	}
	@GetMapping("/structure")
	public List<StructureFilterDto> getStructureByStructureContractId(
			@RequestParam(name = "structureType", required = false) String structureType,
			@RequestParam(name = "contractId", required = false) String contractId) {
		return rfiService.getStructureByStructureTypeContractId(structureType, contractId);
	}

	@GetMapping("/component")
	public List<String> getComponentByStructureTypeStructureContractId(
			@RequestParam(name = "structureType", required = false) String structureType,
			@RequestParam(name = "contractId", required = false) String contractId,
			@RequestParam(name = "structure", required = false) String structure) {
		return rfiService.getComponentByStructureStructureTypeContractId(structureType, contractId, structure);
	}

	@GetMapping("/element")
	public List<String> getElementByStructureTypeStructureComponent(
			@RequestParam(name = "contractId", required = false) String contractId,
			@RequestParam(name = "structureType", required = false) String structureType,
			@RequestParam(name = "structure", required = false) String structure,
			@RequestParam(name = "component", required = false) String component) {
		return rfiService.getElementByStructureStructureTypeComponent(contractId, structureType, structure, component);
	}

	@GetMapping("/activityNames")
	public List<PmisP6ActivityDTO> getActivityNamesByStructureTypeStructureComponentComponentId(
			@RequestParam(name = "structureType", required = false) String structureType,
			@RequestParam(name = "structure", required = false) String structure,
			@RequestParam(name = "component", required = false) String component,
			@RequestParam(name = "componentIds", required = false) List<String> componentIds) {
		return rfiService.getActivityNamesByStructureStructureTypeComponentComponentId(structureType, structure,
				component, componentIds);
	}

	@GetMapping("/rfi-descriptions")
	public ResponseEntity<List<RfiDescriptionDTO>> getRfiDescriptions(@RequestParam List<String> activity) {
		List<RfiDescriptionDTO> descriptions = rfiService.getRfiDescriptionsByActivity(activity);
		return ResponseEntity.ok(descriptions);
	}

	@GetMapping("/rfi-type-descriptions")
	public ResponseEntity<List<RfiDescriptionDTO>> getRfiTypeDescriptions(
	        HttpServletRequest request,
	        @RequestParam String rfitype,
	        @RequestParam(required = false) Long materialId) {


	    String[] rawActivities = request.getParameterValues("activity");

	    List<String> activity = rawActivities == null
	            ? Collections.emptyList()
	            : Arrays.stream(rawActivities)
	                    .filter(Objects::nonNull)
	                    .map(String::trim)
	                    .filter(s -> !s.isEmpty())
	                    .collect(Collectors.toList());

	    List<RfiDescriptionDTO> descriptions =
	            rfiService.getRfiTypeDescriptionsByActivity(
	                    activity,
	                    rfitype,
	                    materialId
	            );

	    return ResponseEntity.ok(descriptions);
	}
	
	
	@GetMapping("/representatives")
	public ResponseEntity<List<String>> getContractorUserNamesWithReportingId(HttpSession session) {
		String loggedInUserName = (String) session.getAttribute("userName");

		if (loggedInUserName == null) {
			return ResponseEntity.status(401).build();
		}

		List<String> usernames = rfiService.getContractorUserNamesWithReportingId(loggedInUserName);
		return ResponseEntity.ok(usernames);
	}

	@GetMapping("/regularUsers")
	public ResponseEntity<?> getRegularUsers(HttpSession session) {

	    String userId = (String) session.getAttribute("userId");
	    String userRole = (String) session.getAttribute("userRoleNameFk");

	    if (userId == null || userId.isEmpty()) {
	        return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
	                .body("Session expired. Please log in again.");
	    }

	    List<Map<String, Object>> representatives;

	    if (userRole != null && userRole.trim().equalsIgnoreCase("IT Admin")) {
	        representatives = rfiService.getAllRepresentativesReportingToContractor();
	    } else {
	        representatives = rfiService.getRegularUsers(userId);
	    }

	    if (representatives.isEmpty()) {
	        return ResponseEntity.status(HttpStatus.NOT_FOUND)
	                .body("No representatives found.");
	    }

	    return ResponseEntity.ok(representatives);
	}

//	 @GetMapping("/contractors")
//	 public ResponseEntity<List<UserDTO>> getContractors() {
//	     List<UserDTO> contractors = rfiService.getContractorsList();
//	     return ResponseEntity.ok(contractors);
//	 }
	
	
	public List<String> getAllowedContractsforContractor(String userId) {

	    if (userId == null) {
	        return Collections.emptyList();
	    }

	    String contractorId = contractorRepo.findContractorIdByUserId(userId);
	    System.out.println("Resolved contractorId for user " + userId + ": " + contractorId);

	    List<ContractDropdownDTO> allowedContracts =
	            rfiService.getAllowedContractsForUser(userId, contractorId);

	    return allowedContracts.stream()
	            .map(ContractDropdownDTO::getContractIdFk)
	            .toList();
	}



	
	
	
	
	
	@GetMapping("/inspection-count")
	public ResponseEntity<Long> getInspectionCount(HttpSession session) {

	    String userId = (String) session.getAttribute("userId");
	    String userName = (String) session.getAttribute("userName");
	    String userRole = (String) session.getAttribute("userRoleNameFk");
	    String userType = (String) session.getAttribute("userTypeFk");

	    if (userName == null || userId == null
	            || (userRole == null && userType == null)) {
	        return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
	    }

	    boolean isAdmin =
	            userRole != null &&
	            (userRole.equalsIgnoreCase("IT Admin")
	             || userRole.equalsIgnoreCase("Super User"));

	    boolean isDataAdmin =
	            (userRole != null &&
	             userRole.equalsIgnoreCase("Data Admin"))
	            || (userType != null &&
	                (userType.equalsIgnoreCase("HOD")
	                 || userType.equalsIgnoreCase("DyHOD")));

	    List<String> contracts = Collections.emptyList();
	    String accessType;

	    if (isAdmin) {
	        // All eligible inspections
	        accessType = "ADMIN";

	    } else if (isDataAdmin) {
	        // All categories, restricted to assigned contracts
	        contracts = rfiRepository
	                .findAssignedContractIds(userId);

	        if (contracts == null || contracts.isEmpty()) {
	            return ResponseEntity.ok(0L);
	        }

	        accessType = "DATA_ADMIN";

	    } else {
	        // Permissions determine visibility per RFI category
	        accessType = "PERMISSION";
	    }

	    if (contracts == null || contracts.isEmpty()) {
	        contracts = Collections.singletonList("__NO_MATCH__");
	    }

	    long count = rfiService.countFilteredInspections(
	            accessType,
	            userId,
	            contracts
	    );

	    return ResponseEntity.ok(count);
	}
	
	
	
	
	
	
	
	
	
	/*
	 * Replace the existing getRfiStatusCounts method with this method and helper.
	 * Required existing fields: rfiRepository.
	 * This is a controller-method snippet; keep it inside your existing controller class.
	 */
	@GetMapping("/status-counts")
	public ResponseEntity<Map<String, Long>> getRfiStatusCounts(HttpSession session) {
	    String userId = (String) session.getAttribute("userId");
	    String userName = (String) session.getAttribute("userName");
	    String userRole = (String) session.getAttribute("userRoleNameFk");
	    String userType = (String) session.getAttribute("userTypeFk");

	    if (userId == null || userId.isBlank()
	            || userName == null
	            || (userRole == null && userType == null)) {
	        return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
	    }

	    Map<String, Long> counts = new LinkedHashMap<>();
	    counts.put("SUBMITTED", 0L);
	    counts.put("RESCHEDULED", 0L);
	    counts.put("APPROVED", 0L);
	    counts.put("REJECTED", 0L);
	    counts.put("CLOSED", 0L);
	    counts.put("PENDING", 0L);

	    String accessType;
	    List<String> contracts = Collections.singletonList("__NO_CONTRACT__");

	    boolean isAdmin = "IT Admin".equalsIgnoreCase(userRole)
	            || "Super User".equalsIgnoreCase(userRole);
	    boolean isDataAdmin = "Data Admin".equalsIgnoreCase(userRole)
	            || "HOD".equalsIgnoreCase(userType)
	            || "DyHOD".equalsIgnoreCase(userType);

	    if (isAdmin) {
	        accessType = "ADMIN";
	    } else if (isDataAdmin) {
	        accessType = "DATA_ADMIN";
	        List<String> assignedContracts = rfiRepository.findAssignedContractIds(userId);
	        if (assignedContracts == null || assignedContracts.isEmpty()) {
	            return ResponseEntity.ok(counts);
	        }
	        contracts = assignedContracts;
	    } else {
	        RfiCategoryPermissionDto permissions =
	                rfiRepository.findInspectionPagePermissions(userId);

	        boolean canCreate = permissions != null && permissions.isCanCreate();
	        boolean canInspect = permissions != null && permissions.isCanInspect();
	        boolean canVerify = permissions != null && permissions.isCanVerify();
	        boolean canValidate = permissions != null && permissions.isCanValidate();
	        boolean canView = permissions != null && permissions.isCanView();

	        if (!canCreate && !canInspect && !canVerify && !canValidate && !canView) {
	            return ResponseEntity.ok(counts);
	        }
	        accessType = "PERMISSION";
	    }

//	    List<String> submittedStatuses = Arrays.asList(
////	            EnumRfiStatus.INSPECTED_BY_CON.name(),
////	            EnumRfiStatus.UNDER_ENGG_RECTIFICATION.name()
//	    );

	    List<String> pendingStatuses;
	    
	    boolean omitContractorInspectionOngoing =
	            "DyHOD".equalsIgnoreCase(userType)
	            || "HOD".equalsIgnoreCase(userType)
	            || "Contractor".equalsIgnoreCase(userRole)
	            || "Engg".equalsIgnoreCase((String) session.getAttribute("departmentFk"));

	    if (omitContractorInspectionOngoing) {
	        pendingStatuses = Arrays.asList(
	                EnumRfiStatus.CREATED.name(),
	                EnumRfiStatus.UPDATED.name(),
	                EnumRfiStatus.REASSIGNED.name(),
	                EnumRfiStatus.UNDER_CON_RECTIFICATION.name()
	        );
	    } else {
	        pendingStatuses = Arrays.asList(
	                EnumRfiStatus.CREATED.name(),
	                EnumRfiStatus.UPDATED.name(),
	                EnumRfiStatus.REASSIGNED.name(),
	                EnumRfiStatus.CON_INSP_ONGOING.name(),
	                EnumRfiStatus.UNDER_CON_RECTIFICATION.name()
	        );
	    }

	    counts.put("SUBMITTED", rfiRepository.countStatusCountsByAccess(
	            accessType, userId, contracts, "STATUS", String.join(",", EnumRfiStatus.INSPECTED_BY_CON.name())));
	    
	    counts.put("RESCHEDULED", rfiRepository.countStatusCountsByAccess(
	            accessType, userId, contracts, "STATUS", EnumRfiStatus.RESCHEDULED.name()));
	    
	 // =====================================================
	 // VALIDATION PENDING COUNT ACCESS
	 // Hierarchy: ADMIN → PERMISSION → HOD → DATA_ADMIN
	 // =====================================================

	 String validationAccessType;

	 List<String> validationContracts =
	         Collections.singletonList("__NO_CONTRACT__");

	 RfiCategoryPermissionDto validationPermissions =
	         rfiRepository.findInspectionPagePermissions(userId);

	 boolean validationCanCreate =
	         validationPermissions != null && validationPermissions.isCanCreate();

	 boolean validationCanInspect =
	         validationPermissions != null && validationPermissions.isCanInspect();

	 boolean validationCanVerify =
	         validationPermissions != null && validationPermissions.isCanVerify();

	 boolean validationCanValidate =
	         validationPermissions != null && validationPermissions.isCanValidate();

	 boolean isValidationHod = "HOD".equalsIgnoreCase(userType);

	 boolean isValidationDataAdmin =
	         "Data Admin".equalsIgnoreCase(userRole);

	 if (isAdmin) {

	     // 1. IT Admin / Super User
	     validationAccessType = "ADMIN";

	 } else if (validationCanCreate
	         || validationCanInspect
	         || validationCanVerify
	         || validationCanValidate) {

	     // 2. Permission-based access
	     validationAccessType = "PERMISSION";

	 } else if (isValidationHod) {

	     // 3. HOD
	     validationAccessType = "HOD";

	     List<String> assignedContracts =
	             rfiRepository.findAssignedContractIds(userId);

	     if (assignedContracts != null && !assignedContracts.isEmpty()) {
	         validationContracts = assignedContracts;
	     } else {
	         validationAccessType = "NO_ACCESS";
	     }

	 } else if (isValidationDataAdmin) {

	     // 4. Data Admin
	     validationAccessType = "DATA_ADMIN";

	     List<String> assignedContracts =
	             rfiRepository.findAssignedContractIds(userId);

	     if (assignedContracts != null && !assignedContracts.isEmpty()) {
	         validationContracts = assignedContracts;
	     } else {
	         validationAccessType = "NO_ACCESS";
	     }

	 } else {

	     // 5. No access
	     validationAccessType = "NO_ACCESS";
	 }
	 
	 counts.put("VALIDATION_PENDING",
		        "NO_ACCESS".equals(validationAccessType)
		                ? 0L
		                : rfiRepository.countValidationPendingByAccess(
		                        validationAccessType,
		                        userId,
		                        validationContracts,
		                        validationCanCreate,
		                        validationCanInspect,
		                        validationCanVerify,
		                        validationCanValidate
		                ));
	 
	    
		    counts.put("REOPENED", rfiRepository.countStatusCountsByAccess(
		            accessType, userId, contracts, "REOPENED", null));
	    
	    counts.put("PENDING", rfiRepository.countStatusCountsByAccess(
	            accessType, userId, contracts, "STATUS", String.join(",", pendingStatuses)));

	    // Use the same accepted/rejected definitions as the ADMIN count queries,
	    // but apply the current user's access scope inside the shared repository query.
	    counts.put("APPROVED", rfiRepository.countStatusCountsByAccess(
	            accessType, userId, contracts, "APPROVED", ""));
	    counts.put("REJECTED", rfiRepository.countStatusCountsByAccess(
	            accessType, userId, contracts, "REJECTED", ""));
	    counts.put("CLOSED", rfiRepository.countStatusCountsByAccess(
	            accessType, userId, contracts, "CLOSED", ""));

	    return ResponseEntity.ok(counts);
	}

	
	
	
	
	
	
	
	
	
	
	
	
	
	
	
	
	
	@GetMapping("/rfi-details/{id}")
	public ResponseEntity<RfiInspectionDetailsDTO> getRfiDetails(
	        @PathVariable Long id) {

	    RfiInspectionDetailsDTO response =
	            rfiService.getRfiInspectionDetails(id);

	    if (response == null) {
	        return ResponseEntity.notFound().build();
	    }

	    return ResponseEntity.ok(response);
	}
	
	
	
	
	private void addUserIds(Set<String> recipientUserIds, String userIds) {
	    if (userIds == null || userIds.isBlank()) {
	        return;
	    }

	    Arrays.stream(userIds.split(","))
	            .map(String::trim)
	            .filter(id -> !id.isEmpty())
	            .forEach(recipientUserIds::add);
	}
	


@DeleteMapping("/delete")
public ResponseEntity<String> deleteRFI(
        @RequestBody RFI_DTO rfiParm,
        HttpSession session) {

    String userName = (String) session.getAttribute("userName");
    String userId = (String) session.getAttribute("userId");

    if (userName == null || userName.isBlank()
            || userId == null || userId.isBlank()) {
        return ResponseEntity.badRequest()
                .body("Login Session Expired or Something went wrong!");
    }

    Optional<RFI> rfiOpt = rfiRepository.findById(rfiParm.getId());

    if (rfiOpt.isEmpty()) {
        return ResponseEntity.notFound().build();
    }

    RFI rfi = rfiOpt.get();

    // Soft delete
    rfi.setIsDeleted(true);
    rfi.setReasonForDelete(rfiParm.getDescription());
    rfi.setStatus(EnumRfiStatus.DELETED);
    rfi.setAction("Deleted");
    rfi.setUpdatedAt(new Date());

    rfiRepository.save(rfi);

    // Notify relevant users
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

            String reason = rfiParm.getDescription();
            if (reason == null || reason.isBlank()) {
                reason = "No reason provided";
            }

            String title = "RFI Deleted";

            String body = "RFI " + rfiNumber
                    + " has been deleted by " + userName.trim()
                    + ". Reason: " + reason.trim();

            String redirectUrl = "/rfi/log/" + rfi.getId();

            Map<String, String> notificationData = new HashMap<>();
            notificationData.put("type", "RFI_DELETED");
            notificationData.put(
                    "referenceId",
                    String.valueOf(rfi.getId())
            );
            notificationData.put("referenceType", "RFI");
            notificationData.put("redirectUrl", redirectUrl);
            notificationData.put("deletedByUserId", userId);
            notificationData.put("deletedByUserName", userName.trim());
            notificationData.put("reason", reason.trim());

            notificationService.notifyUsers(
                    recipientUserIds,
                    title,
                    body,
                    "RFI_DELETED",
                    String.valueOf(rfi.getId()),
                    "RFI",
                    redirectUrl,
                    notificationData
            );
        }

    } catch (Exception ex) {
        System.err.println(
                "Failed to send deletion notification for RFI ID "
                        + rfi.getId() + ": " + ex.getMessage()
        );
    }

    return ResponseEntity.ok("RFI marked as deleted successfully!");
}



	@PutMapping("/update/{id}")
	public ResponseEntity<String> updateRfi(@PathVariable Long id, @RequestBody RFI_DTO rfiDto) {
		String result = rfiService.updateRfi(id, rfiDto);
		return ResponseEntity.ok(result);
	}

	@PostMapping("/assign-client-person")
	public ResponseEntity<String> assignPersonToClient(
	        @RequestBody AssignPersonDTO assignDTO,
	        HttpSession session) {

	    String assignedByUserName = (String) session.getAttribute("userName");

	    boolean success = rfiService.assignPersonToClient(
	            assignDTO, assignedByUserName);

	    if (success) {
	        return ResponseEntity.ok("Assigned successfully");
	    } else {
	        return ResponseEntity.status(HttpStatus.NOT_FOUND)
	                .body("RFI not found");
	    }
	}
	
	
	
	@PostMapping("/startDSCSigning")
	public ResponseEntity<?> startDSCSigning(
			@RequestBody Map<String, Object> request
	) {

		try {

			System.out.println("DSC Request Received");

			System.out.println(request);

			Map<String, Object> response = new HashMap<>();

			response.put("status", "SUCCESS");
			response.put("message", "DSC signing initialized");

			return ResponseEntity.ok(response);

		} catch (Exception e) {

			e.printStackTrace();

			Map<String, Object> error = new HashMap<>();

			error.put("status", "FAILED");
			error.put("message", e.getMessage());

			return ResponseEntity.badRequest().body(error);
		}
	}	
	
	
@PostMapping("/saveDSCResponse")
public ResponseEntity<?> saveDSCResponse(
        @RequestBody Map<String, Object> request
) {

    try {

        String userId = (String) request.get("userId");

        String signedResponse =
                (String) request.get("signedResponse");
String folderPath =
        "C:/Users/OpsAdmin/frontend/dsc/"
        + userId + "/";

        File folder = new File(folderPath);

        if (!folder.exists()) {
            folder.mkdirs();
        }

        // file save
        File file =
                new File(folderPath + "signedHashResponse.xml");

        try (FileWriter writer = new FileWriter(file)) {

            writer.write(signedResponse);
        }

        Map<String, Object> response =
                new HashMap<>();

        response.put("status", "SUCCESS");

        response.put(
                "message",
                "DSC response saved successfully"
        );

        return ResponseEntity.ok(response);

    } catch (Exception e) {

        e.printStackTrace();

        Map<String, Object> error =
                new HashMap<>();

        error.put("status", "FAILED");

        error.put("message", e.getMessage());

        return ResponseEntity
                .badRequest()
                .body(error);
    }
}	
	


	
	
	
	
	

	@PostMapping("/close/rfi/{rfiId}")
	public ResponseEntity<String> closeRfi(@PathVariable Long rfiId) {
		try {
			String result = rfiService.closeRfi(rfiId);

			if ("RFI closed successfully".equals(result)) {
				return ResponseEntity.ok(result);
			} else {
				return ResponseEntity.badRequest().body(result);
			}
		} catch (Exception ex) {
			return ResponseEntity.badRequest().body("Failed to close RFI. Please try again.");
		}
	}

	@GetMapping("/auto-cancel")
	public ResponseEntity<String> autoCancelExpiredRfis() {
		rfiService.autoCancelRFIs();
		return ResponseEntity.ok("Auto-cancellation completed successfully");
	}
	
	
	
	


	@PostMapping("/rfi-details")
	public ResponseEntity<List<RfiListDTO>> getRfisBasedOnRole(
	        @RequestBody RfiFilterRequestDto request,
	        HttpSession session) {

	    String userName = (String) session.getAttribute("userName");
	    String userRole = (String) session.getAttribute("userRoleNameFk");
	    String userType = (String) session.getAttribute("userTypeFk");
	    String userId = (String) session.getAttribute("userId");

	    if (userName == null || userId == null) {
	        return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
	    }

	    boolean isAdmin =
	            userRole != null &&
	            ("IT Admin".equalsIgnoreCase(userRole)
	             || "Super User".equalsIgnoreCase(userRole));

	    boolean isDataAdmin =
	            (userRole != null &&
	             "Data Admin".equalsIgnoreCase(userRole))
	            || (userType != null &&
	                ("HOD".equalsIgnoreCase(userType)
	                 || "DyHOD".equalsIgnoreCase(userType)));

	    String accessType;
	    List<String> contracts = Collections.emptyList();

	    if (isAdmin) {
	        accessType = "ADMIN";

	    } else if (isDataAdmin) {
	        accessType = "DATA_ADMIN";

	        contracts = Optional.ofNullable(
	                rfiRepository.findAssignedContractIds(userId)
	        ).orElse(Collections.emptyList());

	        if (contracts.isEmpty()) {
	            return ResponseEntity.ok(Collections.emptyList());
	        }

	    } else {
	        RfiCategoryPermissionDto permissions =
	                rfiRepository.findInspectionPagePermissions(userId);

	        if (permissions == null
	                || (!permissions.isCanCreate()
	                    && !permissions.isCanInspect()
	                    && !permissions.isCanVerify()
	                    && !permissions.isCanValidate()
	                    && !permissions.isCanView())) {
	            return ResponseEntity.ok(Collections.emptyList());
	        }

	        // Category-specific permissions are checked in the SQL query.
	        accessType = "PERMISSION";
	    }

	    if (contracts == null || contracts.isEmpty()) {
	        contracts = Collections.singletonList("__NO_MATCH__");
	    }

	    return ResponseEntity.ok(
	            rfiService.getFilteredRFIs(
	                    request,
	                    accessType,
	                    userId,
	                    contracts
	            )
	    );
	}
	
	
	
	
	
	
	
	
	
	
//Filter Controller inspection.jsx and created rfi and update rfi and rfiLog.jsx
	
	private void setFilterUserDetails(
			RfiFilterRequestDto request,
	        HttpSession session) {

	    request.setUserRole(
	            (String) session.getAttribute("userRoleNameFk")
	    );

	    request.setUserType(
	            (String) session.getAttribute("userTypeFk")
	    );

	    request.setUserId(
	            (String) session.getAttribute("userId")
	    );

	    request.setDepartment(
	            (String) session.getAttribute("departmentFk")
	    );
	}
	
// Inspection Page filters

	// ============================================================
	// PROJECT
	// ============================================================

	@PostMapping("/filter-project")
	public ResponseEntity<List<ProjectFilterDto>> getProjectFilter(
	        @RequestBody(required = false) RfiFilterRequestDto request,
	        HttpSession session) {

	    if (request == null) {
	        request = new RfiFilterRequestDto();
	    }

	    setFilterUserDetails(request, session);

	    return ResponseEntity.ok(
	            rfiService.getRfiProjectsFilter(request)
	    );
	}


	// ============================================================
	// CONTRACT
	// ============================================================

	@PostMapping("/filter-contract")
	public ResponseEntity<List<ContractFilterDto>> getContractFilter(
	        @RequestBody(required = false) RfiFilterRequestDto request,
	        HttpSession session) {

	    if (request == null) {
	        request = new RfiFilterRequestDto();
	    }

	    setFilterUserDetails(request, session);

	    return ResponseEntity.ok(
	            rfiService.getRfiContractsFilter(request)
	    );
	}


	// ============================================================
	// STRUCTURE TYPE
	// ============================================================

	@PostMapping("/filter-structure-type")
	public ResponseEntity<List<StructureTypeFilterDto>> getStructureTypeFilter(
	        @RequestBody(required = false) RfiFilterRequestDto request,
	        HttpSession session) {

	    if (request == null) {
	        request = new RfiFilterRequestDto();
	    }

	    setFilterUserDetails(request, session);

	    return ResponseEntity.ok(
	            rfiService.getRfiStructureTypesFilter(request)
	    );
	}


	// ============================================================
	// STRUCTURE
	// ============================================================

	@PostMapping("/filter-structure")
	public ResponseEntity<List<StructureFilterDto>> getStructureFilter(
	        @RequestBody(required = false) RfiFilterRequestDto request,
	        HttpSession session) {

	    if (request == null) {
	        request = new RfiFilterRequestDto();
	    }

	    setFilterUserDetails(request, session);

	    return ResponseEntity.ok(
	            rfiService.getRfiStructuresFilter(request)
	    );
	}


	// ============================================================
	// TEST NAME
	// ============================================================

	@PostMapping("/filter-test-names")
	public ResponseEntity<List<TestFilterDto>> getTestFilter(
	        @RequestBody(required = false) RfiFilterRequestDto request,
	        HttpSession session) {

	    if (request == null) {
	        request = new RfiFilterRequestDto();
	    }

	    setFilterUserDetails(request, session);

	    return ResponseEntity.ok(
	            rfiService.getRfiTestsFilter(request)
	    );
	}


	// ============================================================
	// MATERIAL
	// ============================================================

	@PostMapping("/filter-material")
	public ResponseEntity<List<MaterialFilterDto>> getMaterialFilter(
	        @RequestBody(required = false) RfiFilterRequestDto request,
	        HttpSession session) {

	    if (request == null) {
	        request = new RfiFilterRequestDto();
	    }

	    setFilterUserDetails(request, session);

	    return ResponseEntity.ok(
	            rfiService.getRfiMaterialsFilter(request)
	    );
	}


	// ============================================================
	// RFI CATEGORY
	// ============================================================

	@PostMapping("/filter-rfi-category")
	public ResponseEntity<List<String>> getRfiCategoryFilter(
	        @RequestBody(required = false) RfiFilterRequestDto request,
	        HttpSession session) {

	    if (request == null) {
	        request = new RfiFilterRequestDto();
	    }

	    setFilterUserDetails(request, session);

	    return ResponseEntity.ok(
	            rfiService.getRfiCategoriesFilter(request)
	    );
	}


	// ============================================================
	// QUALITY / SAFETY
	// ============================================================

	@PostMapping("/filter-quality-safety")
	public ResponseEntity<List<QualitySafetyFilterDto>> getQualitySafetyFilter(
	        @RequestBody(required = false) RfiFilterRequestDto request,
	        HttpSession session) {

	    if (request == null) {
	        request = new RfiFilterRequestDto();
	    }

	    setFilterUserDetails(request, session);

	    return ResponseEntity.ok(
	            rfiService.getQualitySafetyFilter(request)
	    );
	}
	
	
	@GetMapping("/engineer-names")
	public ResponseEntity<List<EngineerUserDTO>> getEngineersForRfiCategory(
	        @RequestParam String rfiCategory,
	        @RequestParam String contractId) {

	    try {
	        List<EngineerUserDTO> engineers =
	                rfiService.getEngineersForRfiCategory(
	                        rfiCategory,
	                        contractId
	                );

	        return ResponseEntity.ok(engineers);

	    } catch (IllegalArgumentException e) {
	        return ResponseEntity.badRequest().build();

	    } catch (Exception e) {
	        e.printStackTrace();
	        return ResponseEntity
	                .status(HttpStatus.INTERNAL_SERVER_ERROR)
	                .build();
	    }
	}

	@GetMapping("/regular-roles")
	public ResponseEntity<List<ContractDesignationEngineersDTO>> getRegularEngineers(@RequestParam String userId) {

		Optional<User> users = loginRepo.findById(userId);
		System.out.println("get the username: " + users);


		User user = users.stream().filter(u -> "DyHOD".equalsIgnoreCase(u.getUserTypeFk())).findFirst().orElse(null);

		if (user == null) {
			return ResponseEntity.badRequest().body(Collections.emptyList());
		}

		List<ContractDesignationEngineersDTO> result = loginService.getDesignationWithEngineers(user);
		return ResponseEntity.ok(result);
	}
	

	@PostMapping("/bulkSubmitNoRfiRequired")
	public ResponseEntity<?> bulkSubmitNoRfiRequired(HttpSession session) {

	    String submitter =
	            (String) session.getAttribute("userId");

	    if (submitter == null || submitter.trim().isEmpty()) {

	        Map<String, Object> response =
	                new HashMap<>();

	        response.put("success", false);
	        response.put("message",
	                "Please login to perform bulk RFI submission.");

	        return ResponseEntity
	                .status(HttpStatus.UNAUTHORIZED)
	                .body(response);
	    }

	    BulkSubmissionResult result =
	            rfiService.processBulkSubmission(submitter);

	    return ResponseEntity.ok(result);
	}
	
	
	// RFI REOPEN API
	
	@PostMapping("/reopen/{rfiId}")
	public ResponseEntity<String> reopenRfi(
	        @PathVariable Long rfiId,
	        @RequestParam String reason,
	        HttpSession session) {

	    String senderUserId =
	            (String) session.getAttribute("userId");

	    String senderUserName =
	            (String) session.getAttribute("userName");

	    String response = rfiService.reopenRfi(
	            rfiId,
	            senderUserId,
	            senderUserName,
	            reason
	    );

	    if (response.contains("successfully")) {
	        return ResponseEntity.ok(response);
	    }

	    return ResponseEntity.badRequest().body(response);
	}
	
	
	@GetMapping("/reopen-access")
	public ResponseEntity<?> getReopenAccess(HttpSession session) {

	    String userId = (String) session.getAttribute("userId");
	    String userName = (String) session.getAttribute("userName");
	    String userRole = (String) session.getAttribute("userRoleNameFk");
	    String userType = (String) session.getAttribute("userTypeFk");

	    if (userId == null || userName == null
	            || (userRole == null && userType == null)) {
	        return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
	                .body("Session expired");
	    }

	    boolean isAdmin = userRole != null
	            && (userRole.equalsIgnoreCase("IT Admin")
	                || userRole.equalsIgnoreCase("Super User"));

	    boolean canReopen = isAdmin || rfiService.hasReopenAccess(userId);

	    return ResponseEntity.ok(Map.of("canReopen", canReopen));
	}

}
