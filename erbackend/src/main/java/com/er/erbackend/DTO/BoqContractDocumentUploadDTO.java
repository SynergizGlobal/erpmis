package com.er.erbackend.DTO;

import org.springframework.web.multipart.MultipartFile;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;


import lombok.NoArgsConstructor;


@NoArgsConstructor
public class BoqContractDocumentUploadDTO {

	@NotNull(message = "Project ID is required")
	private String projectId;

	@NotNull(message = "Contract ID is required")
	private String contractId;

	@NotNull(message = "Document Type ID is required")
	private Long documentTypeId;

	@NotBlank(message = "File ID is required")
	private String fileId;

	@NotNull(message = "PDF file is required")
	private MultipartFile file;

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

	public String getFileId() {
		return fileId;
	}

	public void setFileId(String fileId) {
		this.fileId = fileId;
	}

	public MultipartFile getFile() {
		return file;
	}

	public void setFile(MultipartFile file) {
		this.file = file;
	}
	

}
