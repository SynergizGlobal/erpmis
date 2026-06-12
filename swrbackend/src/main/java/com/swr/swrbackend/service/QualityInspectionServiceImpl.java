package com.swr.swrbackend.service;

import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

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
import com.swr.swrbackend.repo.IQualityInspectionRepository;

@Service
public class QualityInspectionServiceImpl implements IQualityInspectionService {
	
	
	@Autowired
	IQualityInspectionRepository repository;
		

	@Override
	public String handleSaveAndSubmit(QualityInspection obj) {
		
		
		String res =  repository.handleSaveAndSubmit(obj);
		return res;
	}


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
	public List<StructureTypeDTO> getStructureTypesForQualityInspection(QualityInspectionRequestDTO requestDTO)
			throws Exception {
		
		return repository.getStructureTypesForQualityInspection(requestDTO);
	}


	@Override
	public List<StructureDTO> getStructuresForQualityInspection(QualityInspectionRequestDTO requestDTO)
			throws Exception {
	
		return repository.getStructuresForQualityInspection( requestDTO);
				
	}


	@Override
	public List<ItemDTO> getItemsByStructureType(String structureTypeFk) throws Exception {
		
		return  repository. getItemsByStructureType( structureTypeFk);
	}


	@Override
	public List<CategoryDTO> getCategoriesForQualityInspection(String itemIdFk) throws Exception {
	
		return repository.getCategoriesForQualityInspection(itemIdFk);
	}


	@Override
	public List<SubCategoryDTO> getSubCategoriesForQualityInspection(String itemIdFk, String categoryIdFk)
			throws Exception {
	
		return  repository.getSubCategoriesForQualityInspection( itemIdFk, categoryIdFk);
	}


	@Override
	public List<TestParameterDTO> getTestParameters(String itemIdFk, String categoryIdFk, String subCategoryIdFk)
			throws Exception {
		
		return repository.getTestParameters( itemIdFk, categoryIdFk,  subCategoryIdFk);
	}


	@Override
	public List<InspectionTypeDTO> getAllInspectionTypes() throws Exception {
		
		return  repository.getAllInspectionTypes();
	}
	
    @Override
    public List<Map<String, Object>> getQualityInspectionFilter(
            QualityInspectionFilterDTO obj)
            throws Exception {

        return repository
                .getQualityInspectionFilter(obj);
    }
    
    
    
    
    
 // ======================================================
 // SERVICE IMPL METHODS
 // ======================================================

 @Override
 public List<Map<String, Object>> getProjectFilter(
         QualityInspectionFilterDTO obj)
         throws Exception {

     return repository
             .getProjectFilter(obj);
 }

 @Override
 public List<Map<String, Object>> getSectionFilter(
         QualityInspectionFilterDTO obj)
         throws Exception {

     return repository
             .getSectionFilter(obj);
 }

 @Override
 public List<Map<String, Object>> getContractFilter(
         QualityInspectionFilterDTO obj)
         throws Exception {

     return repository
             .getContractFilter(obj);
 }

 @Override
 public List<Map<String, Object>> getStructureTypeFilter(
         QualityInspectionFilterDTO obj)
         throws Exception {

     return repository
             .getStructureTypeFilter(obj);
 }

 @Override
 public List<Map<String, Object>> getStructureFilter(
         QualityInspectionFilterDTO obj)
         throws Exception {

     return repository
             .getStructureFilter(obj);
 }


 @Override
 public QualityInspectionViewDTO getInspectionById(String inspectionId) throws Exception {

	  return repository
	             .getInspectionById(inspectionId);
 }



}
