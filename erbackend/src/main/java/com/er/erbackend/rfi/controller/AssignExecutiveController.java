package com.er.erbackend.rfi.controller;

import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Set;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.er.erbackend.rfi.dto.AssignExecutiveRequest;
import com.er.erbackend.rfi.dto.AssignExecutiveResponse;
import com.er.erbackend.rfi.dto.ContractInfoProjection;
import com.er.erbackend.rfi.dto.ExecutiveDTO;
import com.er.erbackend.rfi.dto.ProjectDTO;
import com.er.erbackend.rfi.dto.StructureFilterDto;
import com.er.erbackend.rfi.dto.StructureMappingDto;
import com.er.erbackend.rfi.dto.StructureTypesFilterDto;
import com.er.erbackend.rfi.dto.StructuresFilterDto;
import com.er.erbackend.rfi.entity.AssignExecutiveLog;
import com.er.erbackend.rfi.repository.AssignExecutiveLogRepository;
import com.er.erbackend.rfi.repository.RFIRepository;
import com.er.erbackend.rfi.service.AssignExecutiveService;

import jakarta.servlet.http.HttpSession;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/rfi")
@RequiredArgsConstructor
public class AssignExecutiveController {

	private final AssignExecutiveService assignExecutiveService;
	private final AssignExecutiveLogRepository assignExecutiveLogRepository;
	private final RFIRepository rfiRepository;

	/**
	 * IT Admin can view all latest executive assignments. Data Admin can view only
	 * assignments for their assigned contracts.
	 */
	@GetMapping("/getAssinedExecutiveLogs")
	public ResponseEntity<List<AssignExecutiveResponse>> getAssignments(HttpSession session) {
		String userId = (String) session.getAttribute("userId");
		String userName = (String) session.getAttribute("userName");
		String userRole = (String) session.getAttribute("userRoleNameFk");
		String userType = (String) session.getAttribute("userTypeFk");

		if (userName == null || userId == null || (userRole == null && userType == null)) {
			return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
		}

		if (isAdmin(userRole)) {
			return ResponseEntity.ok(assignExecutiveService.getAllAssignments());
		}

		if (isDataAdmin(userRole, userType)) {
			List<String> assignedContractIds = rfiRepository.findAssignedContractIds(userId);
			if (assignedContractIds == null || assignedContractIds.isEmpty()) {
				return ResponseEntity.ok(Collections.emptyList());
			}
			return ResponseEntity.ok(assignExecutiveService.getAssignmentsByContractIds(assignedContractIds));
		}

		return ResponseEntity.ok(Collections.emptyList());
	}




@PostMapping("/assign-executive")
public ResponseEntity<String> assignExecutive(
        @RequestBody AssignExecutiveRequest request,
        HttpSession session) {

    try {
        String userId = (String) session.getAttribute("userId");

        if (userId == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }

        if (request.getStructureMappings() == null
                || request.getStructureMappings().isEmpty()) {
            return ResponseEntity.badRequest()
                    .body("Please select at least one structure.");
        }

        if (request.getContractId() == null
                || request.getContractId().isEmpty()) {
            return ResponseEntity.badRequest()
                    .body("Please select at least one contract.");
        }

        if (request.getAssignedPersonClient() == null
                || request.getAssignedPersonClient().isEmpty()) {
            return ResponseEntity.badRequest()
                    .body("Please select at least one executive.");
        }

        // Prepare contract name mapping
        Map<String, String> contractNameMap = new HashMap<>();

        if (request.getContract() != null) {
            for (int i = 0; i < request.getContractId().size()
                    && i < request.getContract().size(); i++) {

                contractNameMap.put(
                        request.getContractId().get(i),
                        request.getContract().get(i)
                );
            }
        }

        // Collect all RFI IDs and logs
        Set<Long> allRfiIds = new HashSet<>();
        List<AssignExecutiveLog> logs = new ArrayList<>();

        for (StructureMappingDto mapping : request.getStructureMappings()) {

            String contractId = mapping.getContractId();

            if (contractId == null || contractId.trim().isEmpty()) {
                continue;
            }

            // Prepare assignment log
            AssignExecutiveLog log = new AssignExecutiveLog();

            log.setContract(contractNameMap.get(contractId));
            log.setContractId(contractId);
            log.setStructureType(mapping.getStructureType());
            log.setStructure(mapping.getStructure());
            log.setStructureId(mapping.getStructureId());

            log.setAssignedPersonClient(
                    request.getAssignedPersonClient()
            );

            log.setAssignedPersonDepartment(request.getDepartment());
            log.setAssignedPersonUserId(request.getUserId());
            log.setAssignedBy(userId);

            logs.add(log);

            // Fetch matching RFI IDs
            List<Long> rfiIds =
                    assignExecutiveService.getFilteredOpenedRfiIds(
                            mapping.getStructureType(),
                            mapping.getStructure(),
                            contractId
                    );

            if (rfiIds != null && !rfiIds.isEmpty()) {
                allRfiIds.addAll(rfiIds);
            }
        }

        // One bulk update and one batch save
        assignExecutiveService.assignExecutivesAndSaveLogs(
                new ArrayList<>(allRfiIds),
                request,
                logs
        );

        return ResponseEntity.ok(
                "Executives assigned successfully."
        );

    } catch (Exception e) {
        e.printStackTrace();

        return ResponseEntity.internalServerError()
                .body("Failed to assign executives: " + e.getMessage());
    }
}


	@PostMapping("/assignExecutive/delete/{id}")
	public ResponseEntity<String> deleteAssignedExecutive(@PathVariable("id") Long id) {

		boolean res = assignExecutiveService.deleteAssignExecutiveLog(id);

		if (res) {
			return ResponseEntity.ok("Executives assigned deleted successfully!");
		}

		return ResponseEntity.status(HttpStatus.NOT_FOUND).body("No matching assignment found");
	}

	@GetMapping("/assign-executive/projects")
	public ResponseEntity<List<ProjectDTO>> getAllProjectNames(HttpSession session) {
		String userId = (String) session.getAttribute("userId");
		String userName = (String) session.getAttribute("userName");
		String userRole = (String) session.getAttribute("userRoleNameFk");
		String userType = (String) session.getAttribute("userTypeFk");

		if (userName == null || userId == null || (userRole == null && userType == null)) {
			return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
		}

		if (isAdmin(userRole)) {
			return ResponseEntity.ok(assignExecutiveLogRepository.findDistinctProjectNames());
		}

		if (isDataAdmin(userRole, userType)) {
			List<String> assignedContractIds = rfiRepository.findAssignedContractIds(userId);
			if (assignedContractIds == null || assignedContractIds.isEmpty()) {
				return ResponseEntity.ok(Collections.emptyList());
			}
			return ResponseEntity
					.ok(assignExecutiveLogRepository.findDistinctProjectNamesByContractIds(assignedContractIds));
		}

		return ResponseEntity.ok(Collections.emptyList());
	}

	@GetMapping("/assign-executive/contracts")
	public ResponseEntity<List<ContractInfoProjection>> getContractNamesByProjectId(
	        @RequestParam(name = "projectIds", required = false) List<String> projectIds,
	        HttpSession session) {

	    String userId = (String) session.getAttribute("userId");
	    String userName = (String) session.getAttribute("userName");
	    String userRole = (String) session.getAttribute("userRoleNameFk");
	    String userType = (String) session.getAttribute("userTypeFk");

	    if (userName == null || userId == null ||
	            (userRole == null && userType == null)) {
	        return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
	    }

	    boolean filterByProject = projectIds != null && !projectIds.isEmpty();

	    // Avoid passing an empty collection to the SQL IN clause.
	    if (!filterByProject) {
	        projectIds = Collections.singletonList("-1");
	    }

	    if (isAdmin(userRole)) {
	        return ResponseEntity.ok(
	                assignExecutiveLogRepository.findContractInfoByProjectId(
	                        projectIds, filterByProject
	                )
	        );
	    }

	    if (isDataAdmin(userRole, userType)) {

	        List<String> assignedContractIds =
	                rfiRepository.findAssignedContractIds(userId);

	        if (assignedContractIds == null || assignedContractIds.isEmpty()) {
	            return ResponseEntity.ok(Collections.emptyList());
	        }

	        return ResponseEntity.ok(
	                assignExecutiveLogRepository.findContractInfoByProjectIdAndContractIds(
	                        projectIds, filterByProject, assignedContractIds
	                )
	        );
	    }

	    return ResponseEntity.ok(Collections.emptyList());
	}
	
	@GetMapping("/getExecutivesList")
	public ResponseEntity<List<ExecutiveDTO>> getExcecutives(
	        @RequestParam(name = "contractIds") List<String> contractIds) {

	    List<String> normalizedContractIds = normalizeValues(contractIds, false);

	    if (normalizedContractIds.isEmpty()) {
	        return ResponseEntity.ok(Collections.emptyList());
	    }

	    List<Object[]> rows =
	            assignExecutiveLogRepository.getExcecutives(normalizedContractIds);

	    List<ExecutiveDTO> list = rows.stream()
	            .map(row -> new ExecutiveDTO(
	                    row[0] != null ? row[0].toString() : null,
	                    row[1] != null ? row[1].toString() : null,
	                    row[2] != null ? row[2].toString() : null
	            ))
	            .toList();

	    return ResponseEntity.ok(list);
	}

	@GetMapping("/assign-executive/structureType")
	public ResponseEntity<List<StructureTypesFilterDto>> getStructureTypeByContractIds(
	        @RequestParam(name = "contractIds") List<String> contractIds) {

	    List<String> normalizedContractIds = normalizeValues(contractIds, false);

	    if (normalizedContractIds.isEmpty()) {
	        return ResponseEntity.ok(Collections.emptyList());
	    }

	    return ResponseEntity.ok(
	            assignExecutiveLogRepository.findStructureTypeByContractIds(normalizedContractIds)
	    );
	}

	@GetMapping("/assign-executive/structure")
	public ResponseEntity<List<StructuresFilterDto>> getStructureByStructureTypesAndContractIds(
	        @RequestParam("contractIds") List<String> contractIds,
	        @RequestParam("structureTypes") List<String> structureTypes) {

	    List<String> normalizedContractIds = normalizeValues(contractIds, false);
	    List<String> normalizedStructureTypes = normalizeValues(structureTypes, true);

	    if (normalizedContractIds.isEmpty() || normalizedStructureTypes.isEmpty()) {
	        return ResponseEntity.ok(Collections.emptyList());
	    }

	    List<Object[]> rows = assignExecutiveLogRepository
	            .findStructureByStructureTypesAndContractIds(
	                    normalizedContractIds, normalizedStructureTypes);

	    List<StructuresFilterDto> structures = rows.stream()
	            .map(row -> new StructuresFilterDto(
	                    row[0] != null ? row[0].toString() : null,       // contractId
	                    row[1] != null ? row[1].toString() : null,       // structureTypeFk
	                    row[2] != null ? ((Number) row[2]).intValue() : null, // structureId
	                    row[3] != null ? row[3].toString() : null        // structure
	            ))
	            .toList();

	    return ResponseEntity.ok(structures);
	}

	/**
	 * Trims values, removes null/blank entries and duplicates while preserving order.
	 * Structure types are lowercased for case-insensitive matching.
	 */
	private List<String> normalizeValues(List<String> values, boolean toLowerCase) {
	    if (values == null || values.isEmpty()) {
	        return Collections.emptyList();
	    }

	    return values.stream()
	            .filter(Objects::nonNull)
	            .map(String::trim)
	            .filter(value -> !value.isEmpty())
	            .map(value -> toLowerCase ? value.toLowerCase(Locale.ROOT) : value)
	            .distinct()
	            .toList();
	}

	private boolean isAdmin(String userRole) {
		return userRole != null && (userRole.equalsIgnoreCase("IT Admin") || userRole.equalsIgnoreCase("Super User"));
	}

	private boolean isDataAdmin(String userRole, String userType) {
		return (userRole != null && userRole.equalsIgnoreCase("Data Admin"))
				|| (userType != null && (userType.equalsIgnoreCase("HOD") || userType.equalsIgnoreCase("DyHOD")));
	}

}