package com.er.erbackend.rfi.controller;

import java.io.File;
import java.io.IOException;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.er.erbackend.rfi.dto.ContractFilterDto;
import com.er.erbackend.rfi.dto.ItemFilterDto;
import com.er.erbackend.rfi.dto.MaterialFilterDto;
import com.er.erbackend.rfi.dto.ProjectFilterDto;
import com.er.erbackend.rfi.dto.QualitySafetyFilterDto;
import com.er.erbackend.rfi.dto.RfiCategoryFilterDto;
import com.er.erbackend.rfi.dto.RfiLogDTO;
import com.er.erbackend.rfi.dto.RfiLogFetchDTO;
import com.er.erbackend.rfi.dto.RfiLogFilterRequestDto;
import com.er.erbackend.rfi.dto.RfiLogWrappedDTO;
import com.er.erbackend.rfi.dto.StructureFilterDto;
import com.er.erbackend.rfi.dto.StructureTypeFilterDto;
import com.er.erbackend.rfi.service.RfiLogService;
import com.er.erbackend.rfi.dto.ComponentFilterDto;
import com.er.erbackend.rfi.dto.ElementFilterDto;

import jakarta.servlet.http.HttpSession;
import lombok.RequiredArgsConstructor;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/rfiLog/")
public class RfiLogController {

	private final RfiLogService logService;
	
	
	@Value("${supporting.docs.upload-dir}")
	private String uploadDirSupporting;
	
	@Value("${rfi.attachments.upload-dir}")
	private String uploadDirAttachments;

	@PostMapping("/getAllRfiLogDetails")
	public ResponseEntity<List<RfiLogDTO>> getAllRfiLogDetails(
	        @RequestBody RfiLogFilterRequestDto request,
	        HttpSession session) {

	    String userName =
	            (String) session.getAttribute("userName");

	    String userRole =
	            (String) session.getAttribute("userRoleNameFk");

	    String userId =
	            (String) session.getAttribute("userId");

	    String userType =
	            (String) session.getAttribute("userTypeFk");

	    String department =
	            (String) session.getAttribute("departmentFk");


	    request.setUserName(userName);
	    request.setUserRole(userRole);
	    request.setUserId(userId);
	    request.setUserType(userType);
	    request.setDepartment(department);


	    List<RfiLogDTO> list =
	            logService.listFilteredRfiLog(request);


	    if (list == null || list.isEmpty()) {
	        return ResponseEntity.noContent().build();
	    }

	    return ResponseEntity.ok(list);
	}
	
	
	private void setUserDetails(
	        RfiLogFilterRequestDto request,
	        HttpSession session) {

	    request.setUserName(
	            (String) session.getAttribute("userName")
	    );

	    request.setUserRole(
	            (String) session.getAttribute("userRoleNameFk")
	    );

	    request.setUserId(
	            (String) session.getAttribute("userId")
	    );

	    request.setUserType(
	            (String) session.getAttribute("userTypeFk")
	    );

	    request.setDepartment(
	            (String) session.getAttribute("departmentFk")
	    );
	}
	
	
	// ============================================================
	// RFI LOG FILTERS
	// ============================================================


	// ===================== RFI CATEGORY =====================

	// ============================================================
	// RFI LOG FILTERS
	// ============================================================


	// ===================== RFI CATEGORY =====================

	@PostMapping("/filter-list-rfi-category")
	public ResponseEntity<List<RfiCategoryFilterDto>> getRfiCategoryFilter(

	        @RequestBody(required = false)
	        RfiLogFilterRequestDto request,

	        HttpSession session) {

	    if (request == null) {
	        request = new RfiLogFilterRequestDto();
	    }

	    setUserDetails(request, session);

	    return ResponseEntity.ok(
	            logService.getRfiCategoryFilter(request)
	    );
	}


	// ===================== PROJECT =====================

	@PostMapping("/filter-list-project")
	public ResponseEntity<List<ProjectFilterDto>> getProjectFilter(

	        @RequestBody(required = false)
	        RfiLogFilterRequestDto request,

	        HttpSession session) {

	    if (request == null) {
	        request = new RfiLogFilterRequestDto();
	    }

	    setUserDetails(request, session);

	    return ResponseEntity.ok(
	            logService.getProjectsFilter(request)
	    );
	}


	// ===================== CONTRACT =====================

	@PostMapping("/filter-list-contract")
	public ResponseEntity<List<ContractFilterDto>> getContractFilter(

	        @RequestBody(required = false)
	        RfiLogFilterRequestDto request,

	        HttpSession session) {

	    if (request == null) {
	        request = new RfiLogFilterRequestDto();
	    }

	    setUserDetails(request, session);

	    return ResponseEntity.ok(
	            logService.getContractsFilter(request)
	    );
	}


	// ===================== STRUCTURE TYPE =====================

	@PostMapping("/filter-list-structure-type")
	public ResponseEntity<List<StructureTypeFilterDto>>
	getStructureTypeFilter(

	        @RequestBody(required = false)
	        RfiLogFilterRequestDto request,

	        HttpSession session) {

	    if (request == null) {
	        request = new RfiLogFilterRequestDto();
	    }

	    setUserDetails(request, session);

	    return ResponseEntity.ok(
	            logService.getStructureTypesFilter(request)
	    );
	}


	// ===================== STRUCTURE =====================

	@PostMapping("/filter-list-structure")
	public ResponseEntity<List<StructureFilterDto>>
	getStructureFilter(

	        @RequestBody(required = false)
	        RfiLogFilterRequestDto request,

	        HttpSession session) {

	    if (request == null) {
	        request = new RfiLogFilterRequestDto();
	    }

	    setUserDetails(request, session);

	    return ResponseEntity.ok(
	            logService.getStructuresFilter(request)
	    );
	}
	
	@PostMapping("/filter-list-component")
	public ResponseEntity<List<ComponentFilterDto>>
	getComponentFilter(

	        @RequestBody(required = false)
	        RfiLogFilterRequestDto request,

	        HttpSession session) {

	    if (request == null) {
	        request = new RfiLogFilterRequestDto();
	    }

	    setUserDetails(request, session);

	    return ResponseEntity.ok(
	            logService.getComponentsFilter(request)
	    );
	}


	// ===================== ELEMENT =====================

	@PostMapping("/filter-list-element")
	public ResponseEntity<List<ElementFilterDto>>
	getElementFilter(

	        @RequestBody(required = false)
	        RfiLogFilterRequestDto request,

	        HttpSession session) {

	    if (request == null) {
	        request = new RfiLogFilterRequestDto();
	    }

	    setUserDetails(request, session);

	    return ResponseEntity.ok(
	            logService.getElementsFilter(request)
	    );
	}


	// ===================== ITEM =====================

	@PostMapping("/filter-list-item")
	public ResponseEntity<List<ItemFilterDto>>
	getItemFilter(

	        @RequestBody(required = false)
	        RfiLogFilterRequestDto request,

	        HttpSession session) {

	    if (request == null) {
	        request = new RfiLogFilterRequestDto();
	    }

	    setUserDetails(request, session);

	    return ResponseEntity.ok(
	            logService.getItemsFilter(request)
	    );
	}


	// ===================== MATERIAL =====================

	@PostMapping("/filter-list-material")
	public ResponseEntity<List<MaterialFilterDto>>
	getMaterialFilter(

	        @RequestBody(required = false)
	        RfiLogFilterRequestDto request,

	        HttpSession session) {

	    if (request == null) {
	        request = new RfiLogFilterRequestDto();
	    }

	    setUserDetails(request, session);

	    return ResponseEntity.ok(
	            logService.getMaterialsFilter(request)
	    );
	}


	// ===================== QUALITY / SAFETY =====================

	@PostMapping("/filter-list-quality-safety")
	public ResponseEntity<List<QualitySafetyFilterDto>>
	getQualitySafetyFilter(

	        @RequestBody(required = false)
	        RfiLogFilterRequestDto request,

	        HttpSession session) {

	    if (request == null) {
	        request = new RfiLogFilterRequestDto();
	    }

	    setUserDetails(request, session);

	    return ResponseEntity.ok(
	            logService.getQualitySafetyFilter(request)
	    );
	}	

	@GetMapping("/getRfiReportDetails/{rfiId}")
	public ResponseEntity<RfiLogWrappedDTO> getRfiDetails(@PathVariable Long rfiId) {
		RfiLogWrappedDTO dto = logService.getRfiDetails(rfiId);
	    if (dto.getReportDetails() == null) {
	        return ResponseEntity.noContent().build();
	    }
	    return ResponseEntity.ok(dto);
	}
	
// This method is used for the preview of full file path 	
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

// This method is used for only fileName, serving file by adding the base path like {supporting.docs.upload-dir}
	@GetMapping("/previewFiles/file")
	public ResponseEntity<Resource> serveFileForOnlyFileName(
	        @RequestParam String fileName,
	        @RequestParam String dir) throws IOException {

	    if (fileName == null || fileName.trim().isEmpty()) {
	        return ResponseEntity.badRequest().build();
	    }

	    Path baseDir;

	    if ("attachment".equalsIgnoreCase(dir)) {
	        baseDir = Paths.get(uploadDirAttachments);
	    } else if ("support".equalsIgnoreCase(dir)) {
	        baseDir = Paths.get(uploadDirSupporting);
	    } else {
	        return ResponseEntity.badRequest().body(null); 
	    }

	    Path filePath = baseDir.resolve(fileName).normalize();

	    if (!filePath.startsWith(baseDir.normalize())) {
	        return ResponseEntity.status(403).build(); 
	    }

	    if (!Files.exists(filePath) || !Files.isReadable(filePath)) {
	        return ResponseEntity.notFound().build();
	    }

	    Resource resource = new UrlResource(filePath.toUri());

	    String contentType = Files.probeContentType(filePath);
	    if (contentType == null) {
	        contentType = "application/octet-stream";
	    }

	    return ResponseEntity.ok()
	            .contentType(MediaType.parseMediaType(contentType))
	            .header(HttpHeaders.CONTENT_DISPOSITION,
	                    "inline; filename=\"" + filePath.getFileName().toString() + "\"")
	            .body(resource);
	}


	
	@GetMapping("/pdf/download/{rfiId}/{txnId}")
	public ResponseEntity<byte[]> downloadPdf(@PathVariable String txnId, @PathVariable String rfiId) {
	    try {
	        String downloadedFileName = rfiId + ".pdf"; 
	        File pdfFile = logService.getSignedPdfByTxnId(txnId);
	        byte[] pdfBytes = Files.readAllBytes(pdfFile.toPath());
	        return ResponseEntity.ok()
	                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + downloadedFileName + "\"")
	                .contentType(MediaType.APPLICATION_PDF)
	                .body(pdfBytes);
	    } catch (Exception e) {
	        return ResponseEntity.status(HttpStatus.NOT_FOUND)
	                .body(("PDF not found for txnId: " + txnId).getBytes());
	    }
	}


}
