package com.swr.swrbackend.rfi.controller;

import java.io.File;
import java.io.FileWriter;
import java.util.Arrays;
import java.util.Collections;
import java.util.Date;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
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

import com.swr.swrbackend.entity.User;
import com.swr.swrbackend.rfi.constants.EnumRfiStatus;
import com.swr.swrbackend.rfi.dto.AllowedContractDTO;
import com.swr.swrbackend.rfi.dto.AssignPersonDTO;
import com.swr.swrbackend.rfi.dto.BulkSubmissionResult;
import com.swr.swrbackend.rfi.dto.ContractDesignationEngineersDTO;
import com.swr.swrbackend.rfi.dto.ContractDropdownDTO;
import com.swr.swrbackend.rfi.dto.ContractFilterDto;
import com.swr.swrbackend.rfi.dto.ContractInfoProjection;
import com.swr.swrbackend.rfi.dto.EngineerUserDTO;
import com.swr.swrbackend.rfi.dto.ItemFilterDto;
import com.swr.swrbackend.rfi.dto.MaterialFilterDto;
import com.swr.swrbackend.rfi.dto.PmisP6ActivityDTO;
import com.swr.swrbackend.rfi.dto.ProjectDTO;
import com.swr.swrbackend.rfi.dto.ProjectFilterDto;
import com.swr.swrbackend.rfi.dto.QualitySafetyFilterDto;
import com.swr.swrbackend.rfi.dto.RFI_DTO;
import com.swr.swrbackend.rfi.dto.RfiCategoryPermissionDto;
import com.swr.swrbackend.rfi.dto.RfiDescriptionDTO;
import com.swr.swrbackend.rfi.dto.RfiFilterRequestDto;
import com.swr.swrbackend.rfi.dto.RfiInspectionDetailsDTO;
import com.swr.swrbackend.rfi.dto.RfiListDTO;
import com.swr.swrbackend.rfi.dto.StructureFilterDto;
import com.swr.swrbackend.rfi.dto.StructureTypeFilterDto;
import com.swr.swrbackend.rfi.entity.RFI;
import com.swr.swrbackend.rfi.repository.RFIRepository;
import com.swr.swrbackend.rfi.repository.RfiContractExecutiveRepository;
import com.swr.swrbackend.rfi.repository.RfiContractRepository;
import com.swr.swrbackend.rfi.repository.RfiContractorRepository;
import com.swr.swrbackend.rfi.repository.RfiLoginRepository;
import com.swr.swrbackend.rfi.service.LoginService;
import com.swr.swrbackend.rfi.service.RFIEnclosureService;
import com.swr.swrbackend.rfi.service.RFIService;

import jakarta.servlet.http.HttpSession;
import lombok.RequiredArgsConstructor;


@CrossOrigin(origins = "https://localhost:3000")
@RestController
@RequestMapping("/rfi")
@RequiredArgsConstructor
public class RFIApiController {

	private final RFIService rfiService;

	private final RFIRepository rfiRepository;

	@Autowired
	private RfiContractorRepository contractorRepo;
	
	@Autowired
	private RfiContractExecutiveRepository contractExecutiveRepo;
	
	@Autowired
	private RfiContractRepository contractRepo;
	
	@Autowired
	private RfiLoginRepository loginRepo;
	
	@Autowired
	private LoginService loginService;
	
	@Autowired
	private RFIEnclosureService rfiEnclosureService;	
	

	private static final Logger logger = LoggerFactory.getLogger(RFIApiController.class);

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
	        @RequestParam List<String> activity,
	        @RequestParam String rfitype) {

	    List<RfiDescriptionDTO> descriptions =
	            rfiService.getRfiTypeDescriptionsByActivity(activity, rfitype);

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
	    String userDepartment = (String) session.getAttribute("departmentFk");

	    if (userName == null || userId == null
	            || (userRole == null && userType == null)) {
	        return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
	    }

	    boolean isAdmin =
	            userRole != null && userRole.equalsIgnoreCase("IT Admin");

	    boolean isDataAdmin =
	            userRole != null && userRole.equalsIgnoreCase("Data Admin");

	    boolean isSuperUser =
	            userRole != null && userRole.equalsIgnoreCase("Super User");

	    boolean isDyHod =
	            userType != null && userType.equalsIgnoreCase("DyHOD");

	    String accessType;

	    List<String> contracts = Collections.emptyList();

	    if (isAdmin || isDataAdmin || isSuperUser) {
	        accessType = "ADMIN";
	    } else if (isDyHod) {
	        accessType = "DYHOD";
	    } else if (userRole != null
	            && userRole.equalsIgnoreCase("Contractor")) {

	        contracts = getAllowedContractsforContractor(userId);

	        if (contracts == null || contracts.isEmpty()) {
	            return ResponseEntity.ok(0L);
	        }

	        accessType = "CONTRACTOR";

	    } else if (userDepartment != null
	            && userDepartment.equalsIgnoreCase("Engg")) {

	        accessType = "ENGINEER";

	    } else if (userRole != null
	            && userRole.equalsIgnoreCase("Regular User")) {

	        accessType = "REPRESENTATIVE";

	    } else {
	        accessType = "CREATED_BY";
	    }

	    long inspectionCount = rfiService.countFilteredInspections(
	            accessType,
	            userId,
	            contracts
	    );

	    return ResponseEntity.ok(inspectionCount);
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
	
	

	//Delete RFI...
	@DeleteMapping("/delete")
	public ResponseEntity<String> deleteRFI(@RequestBody RFI_DTO rfiParm, HttpSession session) {

		String userName = (String) session.getAttribute("userName");

		if (userName == null || userName.isEmpty()) {
			return ResponseEntity.badRequest().body("Login Session Expired or Something went wrong!");
		}

		Optional<RFI> rfiOpt = rfiRepository.findById(rfiParm.getId());

		if (!rfiOpt.isPresent()) {
			return ResponseEntity.notFound().build();
		}

		RFI rfi = rfiOpt.get();

		// ✅ soft delete
		rfi.setIsDeleted(true);
		rfi.setReasonForDelete(rfiParm.getDescription());
		rfi.setStatus(EnumRfiStatus.DELETED);
		rfi.setAction("Deleted");
		rfi.setUpdatedAt(new Date());

		rfiRepository.save(rfi);

		return ResponseEntity.ok("RFI marked as deleted successfully!");
	}


	@PutMapping("/update/{id}")
	public ResponseEntity<String> updateRfi(@PathVariable Long id, @RequestBody RFI_DTO rfiDto) {
		String result = rfiService.updateRfi(id, rfiDto);
		return ResponseEntity.ok(result);
	}

	@PostMapping("/assign-client-person")
	public ResponseEntity<String> assignPersonToClient(@RequestBody AssignPersonDTO assignDTO) {
		System.out.println("📌 Incoming Data → RFI: " + assignDTO.getRfi_Id() + " | Client: "
				+ assignDTO.getAssignedPersonClient() + " | Department: " + assignDTO.getClientDepartment());

		boolean success = rfiService.assignPersonToClient(assignDTO);

		if (success) {
			return ResponseEntity.ok("Assigned successfully");
		} else {
			return ResponseEntity.status(HttpStatus.NOT_FOUND).body("RFI not found");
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
	

	@GetMapping("/status-counts")
	public ResponseEntity<Map<String, Long>> getRfiStatusCounts(HttpSession session) {
		String userId = (String) session.getAttribute("userId");
		String userName = (String) session.getAttribute("userName");
		String userRole = (String) session.getAttribute("userRoleNameFk");
		String userType = (String) session.getAttribute("userTypeFk");
		String userDepartment = (String) session.getAttribute("departmentFk");

		if (userName == null || (userRole == null && userType == null)) {
			return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
		}

		boolean isSuperUser = userRole != null && userRole.equalsIgnoreCase("Super User");
		boolean isAdmin = "IT Admin".equalsIgnoreCase(userRole);
		boolean isDyHOD = "DyHOD".equalsIgnoreCase(userType);
		boolean isContractor = "Contractor".equalsIgnoreCase(userRole);
		boolean isRegular = "Regular User".equalsIgnoreCase(userRole);
		boolean isEngineer = "Engg".equalsIgnoreCase(userDepartment);
		boolean isDataAdmin = "Data Admin".equalsIgnoreCase(userRole);

		Map<String, Long> counts = new HashMap<>();

		if (isAdmin || isDataAdmin ||  isSuperUser) {

		    // ✅ Admin, DyHOD, Contractor → ALL RFIs
			counts.put("SUBMITTED", rfiRepository.countByStatusIn(
					    Arrays.asList(
					      EnumRfiStatus.INSPECTED_BY_CON,
					      EnumRfiStatus.UNDER_ENGG_RECTIFICATION)));	
			counts.put("RESCHEDULED", rfiRepository.countByStatus(EnumRfiStatus.RESCHEDULED));
		    counts.put("APPROVED", rfiRepository.countAcceptedInspections());
		    counts.put("REJECTED", rfiRepository.countRejectedInspections());
		    counts.put("CLOSED", rfiRepository.countClosedInspections());

		    List<EnumRfiStatus> pendingStatuses = Arrays.asList(
		            EnumRfiStatus.CREATED,
		            EnumRfiStatus.UPDATED,
		            EnumRfiStatus.REASSIGNED,
		            EnumRfiStatus.CON_INSP_ONGOING,
		            EnumRfiStatus.UNDER_CON_RECTIFICATION
		    );
		    counts.put("PENDING", rfiRepository.countByStatuses(pendingStatuses));

		}
		
		
		else if (isDyHOD) {

			counts.put("SUBMITTED", rfiRepository.countByStatusesAndDyHodUserId(
				    Arrays.asList(
				            EnumRfiStatus.INSPECTED_BY_CON.name(),
				            EnumRfiStatus.UNDER_ENGG_RECTIFICATION.name()
				        ),
				        userId));
			counts.put("RESCHEDULED", rfiRepository.countByStatusAndDyHodUserId(EnumRfiStatus.RESCHEDULED.name(), userName));
		    counts.put("APPROVED", rfiRepository.countAcceptedInspectionsByDyHod(userId));
		    counts.put("REJECTED", rfiRepository.countRejectedInspectionsByDyHod(userId));
		    counts.put("CLOSED", rfiRepository.countClosedInspectionsByDyHOd(userId));

		    List<String> pendingStatuses = Arrays.asList(
		            EnumRfiStatus.CREATED.name(),
		            EnumRfiStatus.UPDATED.name(),
		            EnumRfiStatus.REASSIGNED.name(),
		            EnumRfiStatus.UNDER_CON_RECTIFICATION.name()
		    );

		    counts.put("PENDING",
		            rfiRepository.countByStatusesAndDyHodUserId(
		                    pendingStatuses,
		                    userId));
		

		}
		
		
		else if (isContractor) {

		    List<String> contracts = getAllowedContractsforContractor(userId);

		    if (contracts == null || contracts.isEmpty()) {
		        counts.put("SUBMITTED", 0L);
		        counts.put("RESCHEDULED", 0L);
		        counts.put("APPROVED", 0L);
		        counts.put("REJECTED", 0L);
		        counts.put("CLOSED", 0L);
		        counts.put("PENDING", 0L);

		        return ResponseEntity.ok(counts);
		    }

		    counts.put("SUBMITTED",
		            rfiRepository.countByStatusesAndContracts(
		                    Arrays.asList(
		                            EnumRfiStatus.INSPECTED_BY_CON,
		                            EnumRfiStatus.UNDER_ENGG_RECTIFICATION
		                    ),
		                    contracts));

		    counts.put("RESCHEDULED",
		            rfiRepository.countByStatusAndContracts(
		                    EnumRfiStatus.RESCHEDULED,
		                    contracts));

		    counts.put("APPROVED",
		            rfiRepository.countAcceptedInspectionsByContracts(
		                    contracts));

		    counts.put("REJECTED",
		            rfiRepository.countRejectedInspectionsByContracts(
		                    contracts));

		    counts.put("CLOSED",
		            rfiRepository.countClosedInspectionsByContracts(
		                    contracts));

		    List<EnumRfiStatus> pendingStatuses = Arrays.asList(
		            EnumRfiStatus.CREATED,
		            EnumRfiStatus.UPDATED,
		            EnumRfiStatus.REASSIGNED,
		            EnumRfiStatus.UNDER_CON_RECTIFICATION
		    );

		    counts.put("PENDING",
		            rfiRepository.countByStatusesAndContracts(
		                    pendingStatuses,
		                    contracts));
		}	
		

		else if (isEngineer) {

			counts.put("SUB	MITTED", rfiRepository.countByStatusesAndAssignedPersonUserId(
				    Arrays.asList(
				            EnumRfiStatus.INSPECTED_BY_CON.name(),
				            EnumRfiStatus.UNDER_ENGG_RECTIFICATION.name()
				        ),
				        userId));
			counts.put("RESCHEDULED", rfiRepository.countByStatusAndAssignedPersonUserId(EnumRfiStatus.RESCHEDULED.name(), userName));
		    counts.put("APPROVED", rfiRepository.countAcceptedInspectionsByAssignedTo(userId));
		    counts.put("REJECTED", rfiRepository.countRejectedInspectionsByAssignedTo(userId));
		    counts.put("CLOSED", rfiRepository.countClosedInspectionsByAssignedTo(userId));

		    List<String> pendingStatuses = Arrays.asList(
		            EnumRfiStatus.CREATED.name(),
		            EnumRfiStatus.UPDATED.name(),
		            EnumRfiStatus.REASSIGNED.name(),
		            EnumRfiStatus.UNDER_CON_RECTIFICATION.name()
		    );

		    counts.put("PENDING",
		            rfiRepository.countByStatusesAndAssignedPersonUserId(
		                    pendingStatuses,
		                    userId));
		

		}
		else if (isRegular) {

			counts.put("SUBMITTED", rfiRepository.countByStatusesByRegularUser(
					Arrays.asList(EnumRfiStatus.INSPECTED_BY_CON.name(), EnumRfiStatus.UNDER_ENGG_RECTIFICATION.name()),
					userId));
			counts.put("RESCHEDULED", rfiRepository.countByStatusByRegularUser(EnumRfiStatus.RESCHEDULED, userId));
			counts.put("APPROVED", rfiRepository.countAcceptedInspectionsByRegularUser(userId));
			counts.put("REJECTED", rfiRepository.countRejectedInspectionsByRegularUser(userId));
			counts.put("CLOSED", rfiRepository.countClosedInspectionsByRegularUser(userId));

			List<String> pendingStatuses = Arrays.asList(EnumRfiStatus.CREATED.name(), EnumRfiStatus.UPDATED.name(),
					EnumRfiStatus.REASSIGNED.name(), EnumRfiStatus.CON_INSP_ONGOING.name(),
					EnumRfiStatus.UNDER_CON_RECTIFICATION.name());

			counts.put("PENDING", rfiRepository.countByStatusesByRegularUser(pendingStatuses, userId));

		}
		return ResponseEntity.ok(counts);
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
	
	
	
	
//	@PostMapping("/rfi-details")
//	public ResponseEntity<List<RfiListDTO>> getRfisBasedOnRole(
//	        @RequestBody RfiFilterRequestDto request,
//	        HttpSession session) {
//
//	    String userName =
//	            (String) session.getAttribute("userName");
//
//	    String userRole =
//	            (String) session.getAttribute("userRoleNameFk");
//
//	    String userType =
//	            (String) session.getAttribute("userTypeFk");
//
//	    String userDepartment =
//	            (String) session.getAttribute("departmentFk");
//
//	    String userId =
//	            (String) session.getAttribute("userId");
//
//
//	    if (userName == null || userId == null) {
//	        return ResponseEntity
//	                .status(HttpStatus.UNAUTHORIZED)
//	                .build();
//	    }
//
//
//	    boolean isAdmin =
//	            "IT Admin".equalsIgnoreCase(userRole)
//	            || "Data Admin".equalsIgnoreCase(userRole)
//	            || "Super User".equalsIgnoreCase(userRole);
//
//
//	    boolean isDyHOD =
//	            "DyHOD".equalsIgnoreCase(userType);
//
//
//	    String accessType;
//
//
//	    if (isAdmin) {
//
//	        accessType = "ADMIN";
//
//	    } else if (isDyHOD) {
//
//	        accessType = "DYHOD";
//
//	    } else if ("Contractor".equalsIgnoreCase(userRole)) {
//
//	        accessType = "CONTRACTOR";
//
//	    } else if ("Engg".equalsIgnoreCase(userDepartment)) {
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
//
//	    List<String> contracts =
//	            Collections.emptyList();
//
//
//	    if ("CONTRACTOR".equals(accessType)) {
//
//	        contracts = Optional
//	                .ofNullable(
//	                        getAllowedContractsforContractor(userId)
//	                )
//	                .orElse(Collections.emptyList());
//
//	        if (contracts.isEmpty()) {
//	            return ResponseEntity.ok(
//	                    Collections.emptyList()
//	            );
//	        }
//	    }
//
//
//	    return ResponseEntity.ok(
//	            rfiService.getFilteredRFIs(
//	                    request,
//	                    accessType,
//	                    userId,
//	                    contracts
//	            )
//	    );
//	}

	
	
	
	@PostMapping("/rfi-details")
	public ResponseEntity<List<RfiListDTO>> getRfisBasedOnRole(
	        @RequestBody RfiFilterRequestDto request,
	        HttpSession session) {

	    String userName =
	            (String) session.getAttribute("userName");

	    String userRole =
	            (String) session.getAttribute("userRoleNameFk");

	    String userType =
	            (String) session.getAttribute("userTypeFk");

	    String userDepartment =
	            (String) session.getAttribute("departmentFk");

	    String userId =
	            (String) session.getAttribute("userId");

	    if (userName == null || userId == null) {
	        return ResponseEntity
	                .status(HttpStatus.UNAUTHORIZED)
	                .build();
	    }

	    // Admin access
	    boolean isAdmin =
	            "IT Admin".equalsIgnoreCase(userRole)
	            || "Data Admin".equalsIgnoreCase(userRole)
	            || "Super User".equalsIgnoreCase(userRole);

	    String accessType;

	    if (isAdmin) {

	        accessType = "ADMIN";

	    } else {

	        // Fetch aggregated permissions across all RFI categories
	        RfiCategoryPermissionDto permissions =
	                rfiRepository.findInspectionPagePermissions(userId);

	        if (permissions == null) {
	            return ResponseEntity.ok(Collections.emptyList());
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

	            return ResponseEntity.ok(Collections.emptyList());
	        }

	        // Determine access type from permissions
	        if (canCreate) {

	            accessType = "CONTRACTOR";

	        } else if (canInspect) {

	            accessType = "REPRESENTATIVE";

	        } else if (canVerify) {

	            accessType = "ENGINEER";

	        } else if (canValidate) {

	            accessType = "DYHOD";

	        } else if (canView) {

	            if ("DyHOD".equalsIgnoreCase(userType)) {

	                accessType = "DYHOD";

	            } else if ("Contractor".equalsIgnoreCase(userRole)) {

	                accessType = "CONTRACTOR";

	            } else if ("Engg".equalsIgnoreCase(userDepartment)) {

	                accessType = "ENGINEER";

	            } else if ("Contractor Rep".equalsIgnoreCase(userType)) {

	                accessType = "REPRESENTATIVE";

	            } else {

	                accessType = "CREATED_BY";
	            }

	        } else {

	            return ResponseEntity.ok(Collections.emptyList());
	        }
	    }

	    // Get contracts for contractor access
	    List<String> contracts = Collections.emptyList();

	    if ("CONTRACTOR".equals(accessType)) {

	        contracts = Optional
	                .ofNullable(
	                        getAllowedContractsforContractor(userId)
	                )
	                .orElse(Collections.emptyList());

	        if (contracts.isEmpty()) {
	            return ResponseEntity.ok(Collections.emptyList());
	        }
	    }

	    // Filter using the resolved access type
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
	// ITEM
	// ============================================================

	@PostMapping("/filter-item")
	public ResponseEntity<List<ItemFilterDto>> getItemFilter(
	        @RequestBody(required = false) RfiFilterRequestDto request,
	        HttpSession session) {

	    if (request == null) {
	        request = new RfiFilterRequestDto();
	    }

	    setFilterUserDetails(request, session);

	    return ResponseEntity.ok(
	            rfiService.getRfiItemsFilter(request)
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
	
//	@GetMapping("/engineer-names")
//	public ResponseEntity<List<String>> getEngineerNamesForContract(
//	        @RequestParam String contractId,
//	        HttpSession session) {
//
//	    String userId = (String) session.getAttribute("userId");
//	    String role = (String) session.getAttribute("userRoleNameFk");
//
//	    if (userId == null) {
//	        return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Collections.emptyList());
//	    }
//
//	    // ✅ Allow Data Admin or IT Admin full access
//	    if ("Data Admin".equalsIgnoreCase(role) || "IT Admin".equalsIgnoreCase(role)) {
//	        List<String> engineers = contractExecutiveRepo.findEngineeringUsernamesByContractId(contractId);
//	        return ResponseEntity.ok(engineers);
//	    }
//
//	    List<User> users = loginRepo.findByUserId(userId);
//	    if (users.isEmpty()) {
//	        return ResponseEntity.badRequest().body(Collections.emptyList());
//	    }
//
//	    // ⬇️ For other users: continue DyHOD-based validation
//	    Optional<String> dyHodUserIdOptional = contractRepo.findDyHodUserIdByContractId(contractId);
//	    if (!dyHodUserIdOptional.isPresent()) {
//	        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Collections.emptyList());
//	    }
//
//	    String dyHodUserId = dyHodUserIdOptional.get();
//	    User matchedUser = users.stream()
//	            .filter(u -> u.getUserId().equals(dyHodUserId))
//	            .findFirst()
//	            .orElse(null);
//
//	    if (matchedUser == null) {
//	        return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Collections.emptyList());
//	    }
//
//	    List<AllowedContractDTO> allowedContracts = loginService.getAllowedContractsWithDesignation(matchedUser);
//	    boolean isAllowed = allowedContracts.stream().anyMatch(c -> c.getContractId().equals(contractId));
//
//	    if (!isAllowed) {
//	        return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Collections.emptyList());
//	    }
//
//	    List<String> engineers = contractExecutiveRepo.findEngineeringUsernamesByContractId(contractId);
//	    return ResponseEntity.ok(engineers);
//	}
	
	
	@GetMapping("/engineer-names")
	public ResponseEntity<List<EngineerUserDTO>> getEngineersForRfiCategory(
	        @RequestParam String rfiCategory) {

	    try {

	        List<EngineerUserDTO> engineers =
	                rfiService.getEngineersForRfiCategory(
	                        rfiCategory
	                );

	        return ResponseEntity.ok(engineers);

	    } catch (IllegalArgumentException e) {

	        return ResponseEntity
	                .badRequest()
	                .build();

	    } catch (Exception e) {

	        e.printStackTrace();

	        return ResponseEntity
	                .status(HttpStatus.INTERNAL_SERVER_ERROR)
	                .build();
	    }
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

}
