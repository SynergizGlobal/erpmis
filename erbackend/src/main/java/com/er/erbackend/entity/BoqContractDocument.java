package com.er.erbackend.entity;

import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;


import lombok.NoArgsConstructor;


@Entity
@Table(name = "boq_contract_document")

@NoArgsConstructor
public class BoqContractDocument {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Column(name = "file_id", nullable = false, length = 50)
	private String fileId;

	@Column(name = "project_id", length = 100, nullable = false)
	private String projectId;

	@Column(name = "contract_id", length = 100, nullable = false)
	private String contractId;

	@Column(name = "document_type_id", nullable = false)
	private Long documentTypeId;

	@Column(name = "file_name", nullable = false, length = 255)
	private String fileName;

	@Column(name = "file_path", nullable = false, length = 500)
	private String filePath;

	@Column(name = "file_size")
	private Long fileSize;

	@Column(name = "content_type", length = 100)
	private String contentType = "application/pdf";

	@Column(name = "upload_status", nullable = false, length = 30)
	private String uploadStatus = "UPLOADED";

	@Column(name = "extraction_status", nullable = false, length = 30)
	private String extractionStatus = "PENDING";

	@Column(name = "extraction_error", columnDefinition = "TEXT")
	private String extractionError;

	@Column(name = "is_active", nullable = false)
	private Boolean isActive = true;

	@Column(name = "created_by", length = 100)
	private String createdBy;

	@Column(name = "created_on", nullable = false)
	private LocalDateTime createdOn;

	@Column(name = "modified_by", length = 100)
	private String modifiedBy;

	@Column(name = "modified_on")
	private LocalDateTime modifiedOn;

	@PrePersist
	protected void onCreate() {
		if (createdOn == null) {
			createdOn = LocalDateTime.now();
		}

		if (isActive == null) {
			isActive = true;
		}

		if (uploadStatus == null) {
			uploadStatus = "UPLOADED";
		}

		if (extractionStatus == null) {
			extractionStatus = "PENDING";
		}

		if (contentType == null) {
			contentType = "application/pdf";
		}
	}

	public Long getId() {
		return id;
	}

	public void setId(Long id) {
		this.id = id;
	}

	public String getFileId() {
		return fileId;
	}

	public void setFileId(String fileId) {
		this.fileId = fileId;
	}

	public String getProjectId() {
		return projectId;
	}

	public void setProjectId(String projectId) {
		this.projectId = projectId;
	}

	public String getContractId() {
		return contractId;
	}

	public void setContractId(String contractId) {
		this.contractId = contractId;
	}

	public Long getDocumentTypeId() {
		return documentTypeId;
	}

	public void setDocumentTypeId(Long documentTypeId) {
		this.documentTypeId = documentTypeId;
	}

	public String getFileName() {
		return fileName;
	}

	public void setFileName(String fileName) {
		this.fileName = fileName;
	}

	public String getFilePath() {
		return filePath;
	}

	public void setFilePath(String filePath) {
		this.filePath = filePath;
	}

	public Long getFileSize() {
		return fileSize;
	}

	public void setFileSize(Long fileSize) {
		this.fileSize = fileSize;
	}

	public String getContentType() {
		return contentType;
	}

	public void setContentType(String contentType) {
		this.contentType = contentType;
	}

	public String getUploadStatus() {
		return uploadStatus;
	}

	public void setUploadStatus(String uploadStatus) {
		this.uploadStatus = uploadStatus;
	}

	public String getExtractionStatus() {
		return extractionStatus;
	}

	public void setExtractionStatus(String extractionStatus) {
		this.extractionStatus = extractionStatus;
	}

	public String getExtractionError() {
		return extractionError;
	}

	public void setExtractionError(String extractionError) {
		this.extractionError = extractionError;
	}

	public Boolean getIsActive() {
		return isActive;
	}

	public void setIsActive(Boolean isActive) {
		this.isActive = isActive;
	}

	public String getCreatedBy() {
		return createdBy;
	}

	public void setCreatedBy(String createdBy) {
		this.createdBy = createdBy;
	}

	public LocalDateTime getCreatedOn() {
		return createdOn;
	}

	public void setCreatedOn(LocalDateTime createdOn) {
		this.createdOn = createdOn;
	}

	public String getModifiedBy() {
		return modifiedBy;
	}

	public void setModifiedBy(String modifiedBy) {
		this.modifiedBy = modifiedBy;
	}

	public LocalDateTime getModifiedOn() {
		return modifiedOn;
	}

	public void setModifiedOn(LocalDateTime modifiedOn) {
		this.modifiedOn = modifiedOn;
	}
	
}
