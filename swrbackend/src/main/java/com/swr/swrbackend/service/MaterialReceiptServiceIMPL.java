package com.swr.swrbackend.service;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.swr.swrbackend.DTO.MaterialDocumentDTO;
import com.swr.swrbackend.DTO.MaterialDropdownDTO;
import com.swr.swrbackend.DTO.ProjectDropdownDTO;
import com.swr.swrbackend.DTO.QualityInspectionRequestDTO;
import com.swr.swrbackend.DTO.SectionDropdownDTO;
import com.swr.swrbackend.dms.dto.ContractDTO;
import com.swr.swrbackend.repo.IMaterialReceiptRepo;

@Service
public class MaterialReceiptServiceIMPL implements IMaterialReceiptService {
 
       @Autowired
       private IMaterialReceiptRepo repository;

	@Override
	public List<ProjectDropdownDTO> getProjectsListForQualityInspection(QualityInspectionRequestDTO requestDTO)
			throws Exception {
	
		return repository.getProjectsListForQualityInspection( requestDTO);
	}


	@Override
	public List<SectionDropdownDTO> getSections(String projectId) throws Exception {
		
		return repository.getSections(projectId);
	}


	@Override
	public List<ContractDTO> getContractsListForQualityInspection(QualityInspectionRequestDTO requestDTO)
			throws Exception {
		
		return repository.getContractsListForQualityInspection(requestDTO);
	}


	@Override
	public List<MaterialDropdownDTO> getMaterialsList() {
	
		return repository.getMaterialsList();
	}


	@Override
	public List<MaterialDocumentDTO> getDocumentsByMaterialNames(List<String> materialNames) {
	    return repository.getDocumentsByMaterialNames(materialNames);
	}
	
	
}
