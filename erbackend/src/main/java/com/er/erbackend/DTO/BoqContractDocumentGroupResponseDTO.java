package com.er.erbackend.DTO;

import java.util.List;

public class BoqContractDocumentGroupResponseDTO {

	private String projectId;

	private String contractId;

	private List<BoqContractDocumentResponseDTO> documents;

	private String projectName;

	private String contractShortName;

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

	public List<BoqContractDocumentResponseDTO> getDocuments() {
		return documents;
	}

	public void setDocuments(List<BoqContractDocumentResponseDTO> documents) {
		this.documents = documents;
	}

	public String getProjectName() {
		return projectName;
	}

	public void setProjectName(String projectName) {
		this.projectName = projectName;
	}

	public String getContractShortName() {
		return contractShortName;
	}

	public void setContractShortName(String contractShortName) {
		this.contractShortName = contractShortName;
	}

}