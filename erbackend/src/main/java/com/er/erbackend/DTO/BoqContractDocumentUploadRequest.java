package com.er.erbackend.DTO;

import java.util.List;

public class BoqContractDocumentUploadRequest {

    private String projectId;

    private String contractId;

    private String createdBy;
    
    private List<BoqDocumentDetailsDTO> documents;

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

	public List<BoqDocumentDetailsDTO> getDocuments() {
		return documents;
	}

	public void setDocuments(List<BoqDocumentDetailsDTO> documents) {
		this.documents = documents;
	}

	public String getCreatedBy() {
		return createdBy;
	}

	public void setCreatedBy(String createdBy) {
		this.createdBy = createdBy;
	}
    
	
}