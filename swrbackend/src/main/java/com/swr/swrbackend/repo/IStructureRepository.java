package com.swr.swrbackend.repo;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

import com.swr.swrbackend.DTO.BuildingTypeDTO;
import com.swr.swrbackend.DTO.FormationActivity;
import com.swr.swrbackend.DTO.FullStructureResponse;
import com.swr.swrbackend.DTO.ProjectStructureSummaryDto;
import com.swr.swrbackend.DTO.StationComponentsDTO;
import com.swr.swrbackend.DTO.Structure;
import com.swr.swrbackend.DTO.StructureSummaryDto;

public interface IStructureRepository {

	  List<StructureSummaryDto> getStructureSummaryByProject(String projectId);
	  
	  FullStructureResponse getFullStructureData(String projectId);

	  List<Map<String, Object>> getStructuresByProject(String projectId);
	  
	  List<String> getAllStructureTypes();
	  
	  void insertStructure(String name, String structure, String projectId, String type,
              String details, BigDecimal fromChainage, BigDecimal toChainage);

      void updateStructure(String id, String name, String structure, String type,
              String details, BigDecimal fromChainage, BigDecimal toChainage);

	    void deleteStructure(String structureId);
	    
	    void deleteStructureType(String projectId, String type);
	    
	    List<ProjectStructureSummaryDto> getAllProjectSummaries();
	    
	    Map<String, BigDecimal> getProjectChainage(String projectId);
	    
	    
		List<Structure> getProjectsListForStructureForm(Structure obj) throws Exception;

		List<Structure> getWorkListForStructureForm(Structure obj) throws Exception;

		List<Structure> getContractListForStructureFrom(Structure obj) throws Exception;
		
		List<FormationActivity> getActivitiesStructureTypeFormation() throws Exception;
		
		List<BuildingTypeDTO> getElectricalBuildingTypesElectricalFacilities() throws Exception;
		
		List<StationComponentsDTO> getComponentsStationWorks() throws Exception;


		


		List<Structure> getStructuresListForStructureFrom(Structure obj) throws Exception;
		
		List<Structure> getDepartmentsListForStructureFrom(Structure obj) throws Exception;
		
		List<Structure> getResponsiblePeopleListForStructureForm(Structure obj) throws Exception;

		List<Structure> getWorkStatusListForStructureForm(Structure obj) throws Exception;

		List<Structure> getUnitsListForStructureForm(Structure obj) throws Exception;

		List<Structure> getFileTypeForStructureForm(Structure obj) throws Exception;

    
    
}


