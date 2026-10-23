package com.swr.swrbackend.rfi.controller;

import java.io.File;
import java.io.IOException;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.Collections;
import java.util.List;

import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.swr.swrbackend.rfi.constants.EnumValidation;
import com.swr.swrbackend.rfi.dto.ContractFilterDto;
import com.swr.swrbackend.rfi.dto.GetRfiDTO;
import com.swr.swrbackend.rfi.dto.ProjectFilterDto;
import com.swr.swrbackend.rfi.dto.RfiCategoryFilterDto;
import com.swr.swrbackend.rfi.dto.RfiDetailsDTO;
import com.swr.swrbackend.rfi.dto.RfiValidateDTO;
import com.swr.swrbackend.rfi.dto.RfiValidatorDTO;
import com.swr.swrbackend.rfi.dto.ValidationAccessResponseDto;
import com.swr.swrbackend.rfi.dto.ValidationFilterRequestDto;
import com.swr.swrbackend.rfi.service.RfiValidationService;

import jakarta.servlet.http.HttpSession;
import lombok.RequiredArgsConstructor;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/validation")
public class RfiValidateController {

	private final RfiValidationService rfiValidationService;
	
	
	
	
	@GetMapping("/getValidationAccess")
	public ResponseEntity<ValidationAccessResponseDto> getValidationAccess(
	        HttpSession session) {

	    String userRole =
	            (String) session.getAttribute("userRoleNameFk");

	    String userType =
	            (String) session.getAttribute("userTypeFk");

	    String userId =
	            (String) session.getAttribute("userId");

	    if (userId == null || userId.trim().isEmpty()) {
	        return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
	    }

	    return ResponseEntity.ok(
	            rfiValidationService.getValidationAccess(
	                    userRole, userType, userId));
	}


	@PostMapping("/getRfiValidations")
	public ResponseEntity<List<GetRfiDTO>> showRfiIdsForValidations(
	        @RequestBody(required = false) ValidationFilterRequestDto request,
	        HttpSession session) {

	    if (request == null) {
	        request = new ValidationFilterRequestDto();
	    }

	    String userRole =
	            (String) session.getAttribute("userRoleNameFk");

	    String userType =
	            (String) session.getAttribute("userTypeFk");

	    String userId =
	            (String) session.getAttribute("userId");

	    String department =
	            (String) session.getAttribute("departmentFk");

	    String userName =
	            (String) session.getAttribute("userName");

	    String designation =
	            (String) session.getAttribute("designation");


	    List<GetRfiDTO> list =
	            rfiValidationService.showValidations(
	                    userRole,
	                    userType,
	                    userId,
	                    department,
	                    userName,
	                    designation,
	                    request
	            );

	    if (list == null) {
	        list = Collections.emptyList();
	    }

	    return ResponseEntity.ok(list);
	}



	@GetMapping(value ="/getRfiReportDetail/{rfiId}",
			produces = MediaType.APPLICATION_JSON_VALUE)
	public ResponseEntity<RfiDetailsDTO> getRfiPreview(@PathVariable Long rfiId) {
		RfiDetailsDTO dto = rfiValidationService.getRfiPreview(rfiId);
	    if (dto.getReportDetails() == null) {
	        return ResponseEntity.noContent().build();
	    }
	    return ResponseEntity.ok(dto);
	}

    
    
	@GetMapping("/previewFiles")
	public ResponseEntity<Resource> serveFile(@RequestParam String filepath) throws IOException {
	    String decodedPath = URLDecoder.decode(filepath, StandardCharsets.UTF_8);
	    Path file = Paths.get(decodedPath.replace("\\", File.separator).replace("/", File.separator));
 
	    if (!Files.exists(file) || !Files.isReadable(file)) {
	        return ResponseEntity.notFound().build();
	    }
 
	    Resource resource = new UrlResource(file.toUri());
	    String contentType = Files.probeContentType(file);
	    if (contentType == null) {
	        contentType = "application/octet-stream";
	    }
 
	    return ResponseEntity.ok()
	        .contentType(MediaType.parseMediaType(contentType))
	        .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + file.getFileName().toString() + "\"")
	        .body(resource);
	}
	
	
	// ===================== VALIDATION FILTERS =====================

	@PostMapping("/filter-project")
	public ResponseEntity<List<ProjectFilterDto>> getValidationProjectFilter(
	        @RequestBody(required = false) ValidationFilterRequestDto request,
	        HttpSession session) {

	    if (request == null) {
	        request = new ValidationFilterRequestDto();
	    }

	    String userRole =
	            (String) session.getAttribute("userRoleNameFk");

	    String userType =
	            (String) session.getAttribute("userTypeFk");

	    String userId =
	            (String) session.getAttribute("userId");

	    String department =
	            (String) session.getAttribute("departmentFk");

	    return ResponseEntity.ok(
	            rfiValidationService.getValidationProjectFilter(
	                    userRole,
	                    userType,
	                    userId,
	                    department,
	                    request
	            )
	    );
	}


	@PostMapping("/filter-contract")
	public ResponseEntity<List<ContractFilterDto>> getValidationContractFilter(
	        @RequestBody(required = false) ValidationFilterRequestDto request,
	        HttpSession session) {

	    if (request == null) {
	        request = new ValidationFilterRequestDto();
	    }

	    String userRole =
	            (String) session.getAttribute("userRoleNameFk");

	    String userType =
	            (String) session.getAttribute("userTypeFk");

	    String userId =
	            (String) session.getAttribute("userId");

	    String department =
	            (String) session.getAttribute("departmentFk");

	    return ResponseEntity.ok(
	            rfiValidationService.getValidationContractFilter(
	                    userRole,
	                    userType,
	                    userId,
	                    department,
	                    request
	            )
	    );
	}


	@PostMapping("/filter-rfi-category")
	public ResponseEntity<List<RfiCategoryFilterDto>> getValidationRfiCategoryFilter(
	        @RequestBody(required = false) ValidationFilterRequestDto request,
	        HttpSession session) {

	    if (request == null) {
	        request = new ValidationFilterRequestDto();
	    }

	    String userRole =
	            (String) session.getAttribute("userRoleNameFk");

	    String userType =
	            (String) session.getAttribute("userTypeFk");

	    String userId =
	            (String) session.getAttribute("userId");

	    String department =
	            (String) session.getAttribute("departmentFk");

	    return ResponseEntity.ok(
	            rfiValidationService.getValidationRfiCategoryFilter(
	                    userRole,
	                    userType,
	                    userId,
	                    department,
	                    request
	            )
	    );
	}
	
	
	@GetMapping("/get-validators-list")
	public ResponseEntity<List<RfiValidatorDTO>> getValidatorsList(
	        @RequestParam String contractId,
	        @RequestParam String rfiCategory,
	        @RequestParam Long rfiId) {

	    List<RfiValidatorDTO> validators =
	            rfiValidationService.getValidatorsList(
	                    contractId,
	                    rfiCategory,
	                    rfiId
	            );

	    return ResponseEntity.ok(validators);
	}
	
	
	
	@PostMapping("/send-for-validation/{rfiId}")
	public ResponseEntity<String> sendForValidation(
	        @PathVariable Long rfiId,
	        @RequestParam String sentToUserId,
	        @RequestParam(required = false) String sentToUserName,
	        @RequestParam String validationType,
	        HttpSession session) {

	    try {
	        if (sentToUserId == null || sentToUserId.trim().isEmpty()) {
	            return ResponseEntity.badRequest()
	                    .body("Please select a validator.");
	        }

	        if (validationType == null || validationType.trim().isEmpty()) {
	            return ResponseEntity.badRequest()
	                    .body("Please select a validation type.");
	        }

	        String senderUserName = (String) session.getAttribute("userName");
	        String senderUserId = (String) session.getAttribute("userId");

	        if (senderUserName == null || senderUserId == null) {
	            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
	                    .body("Session expired. Please log in again.");
	        }

	        String result = rfiValidationService.sendRfiForValidation(
	                rfiId,
	                sentToUserId,
	                sentToUserName,
	                validationType,
	                senderUserId,
	                senderUserName
	        );

	        if ("RFI sent for validation successfully.".equals(result)) {
	            return ResponseEntity.ok(result);
	        }

	        return ResponseEntity.badRequest().body(result);

	    } catch (Exception ex) {
	        ex.printStackTrace();

	        return ResponseEntity.internalServerError()
	                .body("Failed to send RFI for validation. Please try again.");
	    }
	}
	
	
	@PostMapping(value = "/validate")
	public ResponseEntity<String> validateRfis(@ModelAttribute RfiValidateDTO dto, HttpSession session) {

		String userId = (String) session.getAttribute("userId");
		String userName = (String) session.getAttribute("userName");


		if ((userId == null || userId.isEmpty()) || (userName == null || userName.isEmpty())) {
			return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
					.body("Login Session has Expired, Please login.");
		}
		dto.setValidatedByUserId(userId);
		dto.setValidatedByUserName(userName);
		boolean success = rfiValidationService.validateRfi(dto);
		if (!success) {
			return ResponseEntity.status(HttpStatus.BAD_REQUEST).body("Failed to validate RFI.");

		} else {
			return ResponseEntity.ok("RFI validated successfully.");
		}
	}


}