package com.er.erbackend.controller;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartHttpServletRequest;

import com.er.erbackend.DTO.BoqContractDocumentResponseDTO;
import com.er.erbackend.DTO.BoqContractDocumentUploadRequest;
import com.er.erbackend.service.BoqContractDocumentService;

import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;

@RestController
@RequestMapping("/api/boq-contract-documents")
public class BoqContractDocumentController {

	@Autowired
	BoqContractDocumentService boqContractDocumentService;

	// Upload multiple documents
	@PostMapping(value = "/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
	public ResponseEntity<?> uploadDocuments(@RequestPart("metadata") BoqContractDocumentUploadRequest request,
			MultipartHttpServletRequest multipartRequest) {

		try {

			List<BoqContractDocumentResponseDTO> response = boqContractDocumentService.uploadDocuments(request,
					multipartRequest);

			return ResponseEntity.ok(response);

		} catch (IllegalArgumentException e) {

			return ResponseEntity.badRequest().body(e.getMessage());

		} catch (Exception e) {

			return ResponseEntity.internalServerError().body("Document upload failed: " + e.getMessage());
		}
	}

	// Get documents by project and contract
	@GetMapping("/project/{projectId}/contract/{contractId}")
	public ResponseEntity<?> getDocuments(@PathVariable String projectId, @PathVariable String contractId) {

		try {

			return ResponseEntity
					.ok(boqContractDocumentService.getDocumentsByProjectAndContract(projectId, contractId));

		} catch (Exception e) {

			return ResponseEntity.internalServerError().body(e.getMessage());
		}
	}

	// Get document by ID
	@GetMapping("/{id}")
	public ResponseEntity<?> getDocumentById(@PathVariable Long id) {

		try {

			return ResponseEntity.ok(boqContractDocumentService.getDocumentById(id));

		} catch (Exception e) {

			return ResponseEntity.internalServerError().body(e.getMessage());
		}
	}

	// Soft delete document
	@DeleteMapping("/{id}")
	public ResponseEntity<?> deleteDocument(@PathVariable Long id) {

		try {

			boolean deleted = boqContractDocumentService.deleteDocument(id);

			if (!deleted) {
				return ResponseEntity.badRequest().body("Document is already deleted");
			}

			return ResponseEntity.ok("Document deleted successfully");

		} catch (Exception e) {

			return ResponseEntity.internalServerError().body(e.getMessage());
		}
	}

	// Get all active BOQ documents grouped by project and contract
	@GetMapping("/list")
	public ResponseEntity<?> getAllActiveDocumentsGrouped() {

		try {

			return ResponseEntity.ok(boqContractDocumentService.getAllActiveDocumentsGrouped());

		} catch (Exception e) {

			return ResponseEntity.internalServerError().body("Failed to fetch BOQ documents: " + e.getMessage());
		}
	}

	// View actual uploaded BOQ document
	
	@GetMapping("/{id}/view")
	public ResponseEntity<Resource> viewDocument(@PathVariable Long id) {
		try {

			BoqContractDocumentResponseDTO document = boqContractDocumentService.getDocumentById(id);

			Resource resource = boqContractDocumentService.viewDocument(id);

			String contentType = document.getContentType();

			// Default to PDF if content type is missing or invalid
			if (contentType == null || contentType.isBlank() || contentType.equalsIgnoreCase("multipart/form-data")) {
				contentType = MediaType.APPLICATION_PDF_VALUE;
			}

			return ResponseEntity.ok().contentType(MediaType.parseMediaType(contentType))
					.header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + document.getFileName() + "\"")
					.body(resource);

		} catch (Exception e) {
			return ResponseEntity.internalServerError().build();
		}
	}
	
	// Download actual uploaded BOQ document
	@GetMapping("/{id}/download")
	public ResponseEntity<Resource> downloadDocument(@PathVariable Long id) {
	    try {

	        BoqContractDocumentResponseDTO document =
	                boqContractDocumentService.getDocumentById(id);

	        Resource resource =
	                boqContractDocumentService.viewDocument(id);

	        return ResponseEntity.ok()
	                .contentType(MediaType.APPLICATION_OCTET_STREAM)
	                .header(
	                        HttpHeaders.CONTENT_DISPOSITION,
	                        "attachment; filename=\"" + document.getFileName() + "\""
	                )
	                .body(resource);

	    } catch (Exception e) {
	        return ResponseEntity.internalServerError().build();
	    }
	}
}