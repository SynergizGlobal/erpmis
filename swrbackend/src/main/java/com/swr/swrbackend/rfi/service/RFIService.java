package com.swr.swrbackend.rfi.service;

import java.util.List;
import java.util.Map;
import java.util.Optional;

import com.swr.swrbackend.rfi.constants.RfiCategory;
import com.swr.swrbackend.rfi.dto.AssignPersonDTO;
import com.swr.swrbackend.rfi.dto.ContractDropdownDTO;
import com.swr.swrbackend.rfi.dto.ContractInfoProjection;
import com.swr.swrbackend.rfi.dto.InspectionItemProjection;
import com.swr.swrbackend.rfi.dto.InspectionSubCategoryProjection;
import com.swr.swrbackend.rfi.dto.InspectionTypeProjection;
import com.swr.swrbackend.rfi.dto.PmisP6ActivityDTO;
import com.swr.swrbackend.rfi.dto.ProjectDTO;
import com.swr.swrbackend.rfi.dto.RFI_DTO;
import com.swr.swrbackend.rfi.dto.RfiDescriptionDTO;
import com.swr.swrbackend.rfi.dto.RfiListDTO;
import com.swr.swrbackend.rfi.entity.RFI;

public interface RFIService {
	RFI createRFI(RFI_DTO dto, String userName,  String userId, String emailId);
	
	List<ProjectDTO> getProjects(String userId, String ContractorId, String Dept);

	List<ContractInfoProjection> getContractShortNamesByWorkId(String workId);

	List<String> getStructureTypeByContractId(String contractId);

	List<String> getStructureByStructureTypeContractId(String structureType, String cpntractId);

	List<String> getComponentByStructureStructureTypeContractId(String structureType, String contractId,
			String structure);

	List<String> getElementByStructureStructureTypeComponent(String contractId, String structureType, String structure,
			String component);

	List<PmisP6ActivityDTO> getActivityNamesByStructureStructureTypeComponentComponentId(String structureType, String structure,
			String component, List<String> componentIds);

	List<RfiListDTO> getAllRFIs();

	String updateRfi(Long id, RFI_DTO rfiDto);

	boolean assignPersonToClient(AssignPersonDTO obj);

	List<RfiListDTO> getRFIsByCreatedBy(String userId);
	
	List<RfiListDTO> getRFIsDyHod(String userId);
	
	List<RfiListDTO> getContractorRFIs(List<String> contracts);

	List<RfiListDTO> getRFIsAssignedTo(String userId);

	int countByTotalRfiCreated();
	
	int rfiCountContractor(List<String> contracts);

	int countByDyHod(String userId);
	
	int countByAssignedTo(String userId);

	int countByCreatedBy(String createdBy);
	
	int countByRegularUser(String userId);

	List<RfiListDTO> getRFIsCreatedBy(String createdBy);

//	List<ContractDropdownDTO> getAllowedContractsForUser(String userId);

	List<ContractDropdownDTO> getAllowedContractsForUser(String userId, String ContractorId);

	List<RfiDescriptionDTO> getRfiDescriptionsByActivity(List<String> activity);


	List<Map<String, Object>> getContractors(String userId);


	List<String> getContractorUserNamesWithReportingId(String loggedInUserName);


	List<RfiListDTO> getRFIsByRepresentative(String userId);

	List<Map<String, Object>> getRegularUsers(String userId);

	List<Map<String, Object>> getAllRepresentativesReportingToContractor();
	
	String closeRfi(long rfiId);
	
	void autoCancelRFIs();
	
	//Filter methods
	
	List<String> getRfiProjectsFilter(
	        String userRole,
	        String userType,
	        String userId,
	        String department,
	        String contract,
	        String requestedFormName);

	List<String> getRfiContractsFilter(
	        String userRole,
	        String userType,
	        String userId,
	        String department,
	        String project,
	        String requestedFormName);

	List<RfiDescriptionDTO> getRfiTypeDescriptionsByActivity(List<String> activity, String rfitype);

	List<ContractInfoProjection> getContractorRepresentatives();


	RFI create(RFI_DTO  rfi, RfiCategory category);
    List<RFI> getAllByCategory(RfiCategory category);
    Optional<RFI> getByIdAndCategory(Long id, RfiCategory category);
    RFI update(Long id, RFI_DTO dto, RfiCategory category);

    Map<String, Integer> getLayerRangeForStructureType(String structureType);

    List<InspectionItemProjection> getInspectionItems();
    List<InspectionSubCategoryProjection> getMaterialsByItemId(Integer itemId);
    List<InspectionTypeProjection> getInspectionTypes();

	List<RfiDescriptionDTO> getRfiDescriptionsByCategory(String rfiCategory);
    
	
}