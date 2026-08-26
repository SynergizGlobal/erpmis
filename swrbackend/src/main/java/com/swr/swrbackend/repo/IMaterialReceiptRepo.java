package com.swr.swrbackend.repo;

import java.util.List;

import com.swr.swrbackend.DTO.MaterialDocumentDTO;
import com.swr.swrbackend.DTO.MaterialDropdownDTO;
import com.swr.swrbackend.DTO.ProjectDropdownDTO;
import com.swr.swrbackend.DTO.QualityInspectionRequestDTO;
import com.swr.swrbackend.DTO.ReferenceItem;
import com.swr.swrbackend.DTO.SectionDropdownDTO;
import com.swr.swrbackend.dms.dto.ContractDTO;

public interface IMaterialReceiptRepo {

	List<ProjectDropdownDTO> getProjectsListForQualityInspection(QualityInspectionRequestDTO requestDTO) throws Exception;

	List<SectionDropdownDTO> getSections(String projectId)throws Exception;

	List<ContractDTO> getContractsListForQualityInspection(QualityInspectionRequestDTO requestDTO)throws Exception;

	List<MaterialDropdownDTO> getMaterialsList();
	
	List<MaterialDocumentDTO> getDocumentsByMaterialNames(List<String> materialNames);

	List<ReferenceItem> findAllMaterials();

	List<ReferenceItem> findAllUoms();

}
