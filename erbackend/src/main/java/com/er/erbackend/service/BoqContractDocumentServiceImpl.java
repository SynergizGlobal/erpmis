package com.er.erbackend.service;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.multipart.MultipartHttpServletRequest;

import com.er.erbackend.DTO.BoqContractDocumentGroupResponseDTO;
import com.er.erbackend.DTO.BoqContractDocumentResponseDTO;
import com.er.erbackend.DTO.BoqContractDocumentUploadRequest;
import com.er.erbackend.DTO.BoqDocumentDetailsDTO;
import com.er.erbackend.entity.BoqContractDocument;
import com.er.erbackend.entity.BoqDocumentType;
import com.er.erbackend.repo.BoqContractDocumentRepository;
import com.er.erbackend.repo.BoqDocumentTypeRepository;

import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;

import com.er.erbackend.repo.BoqProjectContractRepository;

@Service
public class BoqContractDocumentServiceImpl implements BoqContractDocumentService {

	@Autowired
	BoqContractDocumentRepository boqContractDocumentRepository;

	@Autowired
	BoqDocumentTypeRepository boqDocumentTypeRepository;

	@Autowired
	BoqProjectContractRepository boqProjectContractRepository;

	@Value("${erpmis.upload.documents}")
	private String documentUploadPath;

	// 1. Upload multiple documents
	@Override
	@Transactional(rollbackFor = Exception.class)
	public List<BoqContractDocumentResponseDTO> uploadDocuments(BoqContractDocumentUploadRequest request,
			MultipartHttpServletRequest multipartRequest) throws Exception {

		if (request == null) {
			throw new IllegalArgumentException("Upload request cannot be empty");
		}

		if (request.getProjectId() == null || request.getProjectId().isBlank() || request.getContractId() == null
				|| request.getContractId().isBlank()) {
			throw new IllegalArgumentException("Project ID and Contract ID are required");
		}

		if (request.getDocuments() == null || request.getDocuments().isEmpty()) {
			throw new IllegalArgumentException("Please select at least one document");
		}

		Path uploadDirectory = Paths.get(documentUploadPath).toAbsolutePath().normalize();

		Files.createDirectories(uploadDirectory);

		List<Path> uploadedPaths = new ArrayList<>();

		try {

			// Validate all document details before saving files
			for (BoqDocumentDetailsDTO details : request.getDocuments()) {

				if (details.getDocumentTypeId() == null) {
					throw new IllegalArgumentException("Document type is required");
				}

				if (details.getFileName() == null || details.getFileName().isBlank()) {
					throw new IllegalArgumentException("File name is required");
				}

				if (details.getFilePartName() == null || details.getFilePartName().isBlank()) {
					throw new IllegalArgumentException("File part name is required");
				}

				if (boqDocumentTypeRepository.findById(details.getDocumentTypeId()).isEmpty()) {
					throw new IllegalArgumentException("Invalid document type ID: " + details.getDocumentTypeId());
				}

				MultipartFile file = multipartRequest.getFile(details.getFilePartName());

				if (file == null || file.isEmpty()) {
					throw new IllegalArgumentException("File not found for: " + details.getFileName());
				}

				if (file.getSize() > 20L * 1024 * 1024) {
					throw new IllegalArgumentException("File size exceeds 20MB: " + details.getFileName());
				}
			}

			List<BoqContractDocument> entities = new ArrayList<>();

			// Save all physical files and prepare database entities
			for (BoqDocumentDetailsDTO details : request.getDocuments()) {

				MultipartFile file = multipartRequest.getFile(details.getFilePartName());

				String originalFileName = Paths
						.get(file.getOriginalFilename() == null ? "document" : file.getOriginalFilename()).getFileName()
						.toString();

				String extension = "";

				int dotIndex = originalFileName.lastIndexOf(".");

				if (dotIndex > 0) {
					extension = originalFileName.substring(dotIndex);
				}

				String fileId = UUID.randomUUID().toString();

				String storedFileName = fileId + extension;

				Path destination = uploadDirectory.resolve(storedFileName).normalize();

				if (!destination.startsWith(uploadDirectory)) {
					throw new IllegalArgumentException("Invalid file path");
				}

				Files.copy(file.getInputStream(), destination);

				uploadedPaths.add(destination);

				BoqContractDocument entity = new BoqContractDocument();

				entity.setFileId(fileId);
				entity.setProjectId(request.getProjectId());
				entity.setContractId(request.getContractId());
				entity.setDocumentTypeId(details.getDocumentTypeId());
				entity.setFileName(details.getFileName().trim());
				entity.setFilePath(destination.toString());
				entity.setFileSize(file.getSize());
				entity.setContentType(file.getContentType());
				entity.setUploadStatus("UPLOADED");
				entity.setExtractionStatus("PENDING");
				entity.setIsActive(true);
				entity.setCreatedBy(request.getCreatedBy());
				entity.setCreatedOn(LocalDateTime.now());

				entities.add(entity);
			}

			// Save all metadata in database
			List<BoqContractDocument> savedDocuments = boqContractDocumentRepository.saveAll(entities);

			List<BoqContractDocumentResponseDTO> responseList = new ArrayList<>();

			for (BoqContractDocument document : savedDocuments) {
				responseList.add(convertToDTO(document));
			}

			return responseList;

		} catch (Exception e) {

			// Remove physical files if upload or database operation fails
			for (Path uploadedPath : uploadedPaths) {
				try {
					Files.deleteIfExists(uploadedPath);
				} catch (IOException cleanupException) {
					e.addSuppressed(cleanupException);
				}
			}

			throw e;
		}
	}

	// 2. Get documents by project and contract
	@Override
	public List<BoqContractDocumentResponseDTO> getDocumentsByProjectAndContract(String projectId, String contractId)
			throws Exception {

		List<BoqContractDocument> documents = boqContractDocumentRepository
				.findByProjectIdAndContractIdAndIsActiveTrue(projectId, contractId);

		List<BoqContractDocumentResponseDTO> responseList = new ArrayList<>();

		for (BoqContractDocument document : documents) {
			responseList.add(convertToDTO(document));
		}

		return responseList;
	}

	// 3. Get document by ID
	@Override
	public BoqContractDocumentResponseDTO getDocumentById(Long id) throws Exception {

		BoqContractDocument document = boqContractDocumentRepository.findById(id)
				.orElseThrow(() -> new RuntimeException("Document not found with ID: " + id));

		return convertToDTO(document);
	}

	// 4. Soft delete document
	@Override
	@Transactional
	public boolean deleteDocument(Long id) throws Exception {

		BoqContractDocument document = boqContractDocumentRepository.findById(id)
				.orElseThrow(() -> new RuntimeException("Document not found with ID: " + id));

		if (Boolean.FALSE.equals(document.getIsActive())) {
			return false;
		}

		document.setIsActive(false);
		document.setModifiedOn(LocalDateTime.now());

		boqContractDocumentRepository.save(document);

		return true;
	}

	// 5. Convert Entity to Response DTO
	private BoqContractDocumentResponseDTO convertToDTO(BoqContractDocument document) {

		BoqContractDocumentResponseDTO dto = new BoqContractDocumentResponseDTO();

		dto.setId(document.getId());
		dto.setFileId(document.getFileId());
		dto.setProjectId(document.getProjectId());
		dto.setContractId(document.getContractId());
		dto.setDocumentTypeId(document.getDocumentTypeId());
		dto.setFileName(document.getFileName());
		dto.setFileSize(document.getFileSize());
		dto.setContentType(document.getContentType());
		dto.setUploadStatus(document.getUploadStatus());
		dto.setExtractionStatus(document.getExtractionStatus());
		dto.setCreatedOn(document.getCreatedOn());
		dto.setCreatedBy(document.getCreatedBy());

		BoqDocumentType documentType = boqDocumentTypeRepository.findById(document.getDocumentTypeId()).orElse(null);

		if (documentType != null) {
			dto.setDocumentTypeName(documentType.getTypeName());
		}

		dto.setViewUrl("/api/boq-contract-documents/" + document.getId() + "/view");
		dto.setDownloadUrl("/api/boq-contract-documents/" + document.getId() + "/download");

		return dto;
	}

	// 6. Get all active BOQ documents grouped by project and contract
	@Override
	public List<BoqContractDocumentGroupResponseDTO> getAllActiveDocumentsGrouped() throws Exception {

		// Fetch all active BOQ documents
		List<BoqContractDocument> documents = boqContractDocumentRepository.findByIsActiveTrueOrderByCreatedOnDesc();

		// Group documents by projectId and contractId
		Map<String, List<BoqContractDocument>> groupedDocuments = documents.stream()
				.collect(Collectors.groupingBy(document -> document.getProjectId() + "_" + document.getContractId(),
						LinkedHashMap::new, Collectors.toList()));

		List<BoqContractDocumentGroupResponseDTO> responseList = new ArrayList<>();

		// Prepare grouped response
		for (List<BoqContractDocument> group : groupedDocuments.values()) {

			BoqContractDocument firstDocument = group.get(0);

			BoqContractDocumentGroupResponseDTO groupDTO = new BoqContractDocumentGroupResponseDTO();

			// Fetch actual project and contract details
			BoqContractDocumentGroupResponseDTO projectContractDetails = boqProjectContractRepository
					.getProjectContractDetails(firstDocument.getProjectId(), firstDocument.getContractId());

			if (projectContractDetails != null) {

				groupDTO.setProjectId(projectContractDetails.getProjectId());
				groupDTO.setProjectName(projectContractDetails.getProjectName());
				groupDTO.setContractId(projectContractDetails.getContractId());
				groupDTO.setContractShortName(projectContractDetails.getContractShortName());

			}  else {
			    groupDTO.setProjectId(firstDocument.getProjectId());
			    groupDTO.setContractId(firstDocument.getContractId());
			}

			List<BoqContractDocumentResponseDTO> documentDTOs = new ArrayList<>();

			for (BoqContractDocument document : group) {
				documentDTOs.add(convertToDTO(document));
			}

			groupDTO.setDocuments(documentDTOs);

			responseList.add(groupDTO);
		}

		return responseList;
	}

	// View actual uploaded BOQ document
	@Override
	public Resource viewDocument(Long id) throws Exception {

		BoqContractDocument document = boqContractDocumentRepository.findById(id)
				.orElseThrow(() -> new RuntimeException("Document not found with ID: " + id));

		// Check whether document is active
		if (Boolean.FALSE.equals(document.getIsActive())) {
			throw new RuntimeException("Document is inactive");
		}

		// Get the physical file path from database
		Path filePath = Paths.get(document.getFilePath()).toAbsolutePath().normalize();

		// Convert file path into Resource
		Resource resource = new UrlResource(filePath.toUri());

		// Check whether file exists and is readable
		if (!resource.exists() || !resource.isReadable()) {
			throw new RuntimeException("File not found or cannot be read: " + document.getFileName());
		}

		return resource;
	}
}