package com.swr.swrbackend.rfi.controller;

import java.util.Collections;
import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.swr.swrbackend.rfi.dto.AssignExecutiveRequest;
import com.swr.swrbackend.rfi.dto.AssignExecutiveResponse;
import com.swr.swrbackend.rfi.dto.ExecutiveDTO;
import com.swr.swrbackend.rfi.entity.AssignExecutiveLog;
import com.swr.swrbackend.rfi.repository.RfiP6ActivityRepository;
import com.swr.swrbackend.rfi.service.AssignExecutiveService;
import org.springframework.http.HttpStatus;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/rfi")
@RequiredArgsConstructor
public class AssignExecutiveController {
	
	private final AssignExecutiveService assignExecutiveService;
	private final RfiP6ActivityRepository activityRepository;
	
    @GetMapping("/getAssinedExecutiveLogs")
    public ResponseEntity<List<AssignExecutiveResponse>> getAssignments() {
        List<AssignExecutiveResponse> list = assignExecutiveService.getAllAssignments();
        return ResponseEntity.ok(list);
    }
    
	@GetMapping("/getExecutivesList")
	public ResponseEntity<List<ExecutiveDTO>> getExcecutives(
			@RequestParam(name = "contractId", required = true) String contractId) {

		List<ExecutiveDTO> list = activityRepository.getExcecutives(contractId);
		if (list.isEmpty()) {
			return ResponseEntity.ok(Collections.emptyList());
		}

		return ResponseEntity.ok(list);
	}


	
	@PostMapping("/assign-executive")
	public ResponseEntity<String> assignExecutive(
	        @RequestBody AssignExecutiveRequest request) {

	    try {
	        String contracts = String.join(",", request.getContract());
	        String executives = String.join(",", request.getAssignedPersonClient());

	        List<String> structures = request.getStructure();
	        List<String> structureIds = request.getStructureId();

	        if (structures == null || structureIds == null
	                || structures.size() != structureIds.size()) {
	            return ResponseEntity.badRequest()
	                    .body("Structure names and structure IDs must match.");
	        }

	        for (String contractId : request.getContractId()) {

	            for (String structureType : request.getStructureType()) {

	                for (int k = 0; k < structures.size(); k++) {

	                    String structure = structures.get(k);
	                    String structureId = structureIds.get(k);

	                    AssignExecutiveLog log = new AssignExecutiveLog();

	                    log.setContract(contracts);
	                    log.setContractId(contractId);
	                    log.setStructureType(structureType);
	                    log.setStructure(structure);
	                    log.setStructureId(structureId);

	                    log.setAssignedPersonClient(executives);
	                    log.setAssignedPersonDepartment(request.getDepartment());
	                    log.setAssignedPersonUserId(request.getUserId());

	                    List<Long> list =
	                            assignExecutiveService.getFilteredOpenedRfiIds(
	                                    structureType,
	                                    structure,
	                                    contractId
	                            );

	                    if (!list.isEmpty()) {
	                        assignExecutiveService.assignExecutives(list, request);
	                    }

	                    assignExecutiveService.saveAssignment(log);
	                }
	            }
	        }

	        return ResponseEntity.ok("Executive assigned successfully!");

	    } catch (Exception e) {
	        e.printStackTrace();

	        return ResponseEntity.status(500)
	                .body("Error while assigning executive: " + e.getMessage());
	    }
	}



			@PostMapping("/assignExecutive/delete/{id}")
			public ResponseEntity<String> deleteAssignedExecutive(
			        @PathVariable("id") Long id) {
			
			    boolean res = assignExecutiveService
			            .deleteAssignExecutiveLog(id);
			
			    if (res) {
			        return ResponseEntity.ok(
			                "Executives assigned deleted successfully!");
			    }
			
			    return ResponseEntity.status(HttpStatus.NOT_FOUND)
			            .body("No matching assignment found");
			}

}