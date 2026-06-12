package com.swr.swrbackend.repo;

import java.util.List;
import java.util.Map;

import com.swr.swrbackend.DTO.ProjectDropdownDTO;
import com.swr.swrbackend.DTO.QualityInspection;
import com.swr.swrbackend.DTO.QualityInspectionFilterDTO;
import com.swr.swrbackend.DTO.QualityInspectionRequestDTO;
import com.swr.swrbackend.DTO.QualityInspectionViewDTO;
import com.swr.swrbackend.DTO.SectionDropdownDTO;
import com.swr.swrbackend.DTO.StructureDTO;
import com.swr.swrbackend.dms.dto.CategoryDTO;
import com.swr.swrbackend.dms.dto.ContractDTO;
import com.swr.swrbackend.dms.dto.InspectionTypeDTO;
import com.swr.swrbackend.dms.dto.ItemDTO;
import com.swr.swrbackend.dms.dto.StructureTypeDTO;
import com.swr.swrbackend.dms.dto.SubCategoryDTO;
import com.swr.swrbackend.dms.dto.TestParameterDTO;

public interface IQualityInspectionRepository {
	
	
	public String handleSaveAndSubmit(QualityInspection obj);

	  List<ProjectDropdownDTO> getProjectsListForQualityInspection(QualityInspectionRequestDTO requestDTO)throws Exception;

	  List<SectionDropdownDTO> getSections(String projectId) throws Exception;

	  List<ContractDTO> getContractsListForQualityInspection(QualityInspectionRequestDTO requestDTO) throws Exception;

	  List<StructureTypeDTO> getStructureTypesForQualityInspection(QualityInspectionRequestDTO requestDTO)throws Exception;

	  List<StructureDTO> getStructuresForQualityInspection(QualityInspectionRequestDTO requestDTO)throws Exception;

	   List<ItemDTO> getItemsByStructureType(String structureTypeFk) throws Exception;

	    List<CategoryDTO> getCategoriesForQualityInspection(String itemIdFk)throws Exception;

	 List<SubCategoryDTO> getSubCategoriesForQualityInspection(String itemIdFk, String categoryIdFk)throws Exception;

	  List<TestParameterDTO> getTestParameters(String itemIdFk, String categoryIdFk, String subCategoryIdFk)throws Exception;

	   List<InspectionTypeDTO> getAllInspectionTypes()throws Exception;
	   List<Map<String, Object>> getQualityInspectionFilter(
	            QualityInspectionFilterDTO obj
	    ) throws Exception;
	
	List<Map<String, Object>> getProjectFilter(
	        QualityInspectionFilterDTO obj) throws Exception;

	List<Map<String, Object>> getSectionFilter(
	        QualityInspectionFilterDTO obj) throws Exception;

	List<Map<String, Object>> getContractFilter(
	        QualityInspectionFilterDTO obj) throws Exception;

	List<Map<String, Object>> getStructureTypeFilter(
	        QualityInspectionFilterDTO obj) throws Exception;

	List<Map<String, Object>> getStructureFilter(
	        QualityInspectionFilterDTO obj) throws Exception;

	public QualityInspectionViewDTO getInspectionById(String inspectionId) throws Exception;

}
