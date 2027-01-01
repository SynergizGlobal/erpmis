package com.er.erbackend.rfi.service;

import java.util.List;
import java.util.Map;
import java.util.Optional;

import com.er.erbackend.rfi.constants.RfiCategory;
import com.er.erbackend.rfi.dto.AssignPersonDTO;
import com.er.erbackend.rfi.dto.BulkSubmissionResult;
import com.er.erbackend.rfi.dto.ContractDropdownDTO;
import com.er.erbackend.rfi.dto.ContractFilterDto;
import com.er.erbackend.rfi.dto.ContractInfoProjection;
import com.er.erbackend.rfi.dto.EngineerUserDTO;
import com.er.erbackend.rfi.dto.InspectionItemProjection;
import com.er.erbackend.rfi.dto.InspectionSubCategoryProjection;
import com.er.erbackend.rfi.dto.InspectionTypeProjection;
import com.er.erbackend.rfi.dto.MaterialFilterDto;
import com.er.erbackend.rfi.dto.PmisP6ActivityDTO;
import com.er.erbackend.rfi.dto.ProjectDTO;
import com.er.erbackend.rfi.dto.ProjectFilterDto;
import com.er.erbackend.rfi.dto.QualitySafetyFilterDto;
import com.er.erbackend.rfi.dto.RFI_DTO;
import com.er.erbackend.rfi.dto.RfiDescriptionDTO;
import com.er.erbackend.rfi.dto.RfiFilterRequestDto;
import com.er.erbackend.rfi.dto.RfiHomeAccessDto;
import com.er.erbackend.rfi.dto.RfiInspectionDetailsDTO;
import com.er.erbackend.rfi.dto.RfiListDTO;
import com.er.erbackend.rfi.dto.RfiListRfiCategoryBased;
import com.er.erbackend.rfi.dto.RfiMenuAccessDto;
import com.er.erbackend.rfi.dto.StructureFilterDto;
import com.er.erbackend.rfi.dto.StructureTypeFilterDto;
import com.er.erbackend.rfi.dto.TestFilterDto;
import com.er.erbackend.rfi.dto.UserDTO;
import com.er.erbackend.rfi.entity.RFI;

public interface RFIService {
	
	public RfiMenuAccessDto getRfiMenuAccess(
	        String userRole,
	        String userType,
	        String userId);
	
	
	public RfiHomeAccessDto getRfiHomeAccess(
	        String userRole,
	        String userType,
	        String userId);
	
	
	RFI createRFI(RFI_DTO dto, String userName,  String userId, String emailId);
	
	List<ProjectDTO> getProjects(String userId, String ContractorId, String Dept);
	
	


	List<ProjectFilterDto> getProjects(
	        String userId,
	        String userRole,
	        String userType,
	        String category
	);
	
	
	List<ContractFilterDto> getContracts(
	        String userId,
	        String userRole,
	        String userType,
	        String category,
	        String projectId
	);

	List<ContractInfoProjection> getContractShortNamesByWorkId(String workId);

	List<String> getStructureTypeByContractId(String contractId);

	List<StructureFilterDto> getStructureByStructureTypeContractId(String structureType, String cpntractId);

	List<String> getComponentByStructureStructureTypeContractId(String structureType, String contractId,
			String structure);

	List<String> getElementByStructureStructureTypeComponent(String contractId, String structureType, String structure,
			String component);

	List<PmisP6ActivityDTO> getActivityNamesByStructureStructureTypeComponentComponentId(String structureType, String structure,
			String component, List<String> componentIds);

	String updateRfi(Long id, RFI_DTO rfiDto);

	boolean assignPersonToClient(
	        AssignPersonDTO obj, String assignedByUserName);
	
	List<RfiListDTO> getFilteredRFIs(
	        RfiFilterRequestDto request,
	        String accessType,
	        String userId,
	        List<String> contracts);
	
	
	List<RfiListDTO> getRFIsByCreatedBy(String userId);
	
	


	int countByTotalRfiCreated();
	
	int rfiCountContractor(List<String> contracts);

	int countByDyHod(String userId);
	
	int countByAssignedTo(String userId);

	int countByCreatedBy(String createdBy);
	
	int countByRegularUser(String userId);

	
// New method to count inspection	
	
	long countFilteredInspections(
	        String accessType,
	        String userId,
	        List<String> contracts
	);

//	List<ContractDropdownDTO> getAllowedContractsForUser(String userId);

	List<ContractDropdownDTO> getAllowedContractsForUser(String userId, String ContractorId);

	List<RfiDescriptionDTO> getRfiDescriptionsByActivity(List<String> activity);


	List<Map<String, Object>> getContractors(String userId);


	List<String> getContractorUserNamesWithReportingId(String loggedInUserName);



	List<Map<String, Object>> getRegularUsers(String userId);

	List<Map<String, Object>> getAllRepresentativesReportingToContractor();
	
	String closeRfi(long rfiId);
	
	void autoCancelRFIs();
	
	
	RfiInspectionDetailsDTO getRfiInspectionDetails(Long id);
	
	//Filter methods
	
// ===================== FILTER METHODS =====================
	
	List<ProjectFilterDto> getRfiProjectsFilter(
	        RfiFilterRequestDto request);

	List<ContractFilterDto> getRfiContractsFilter(
	        RfiFilterRequestDto request);

	List<StructureTypeFilterDto> getRfiStructureTypesFilter(
	        RfiFilterRequestDto request);

	List<StructureFilterDto> getRfiStructuresFilter(
	        RfiFilterRequestDto request);


	List<MaterialFilterDto> getRfiMaterialsFilter(
	        RfiFilterRequestDto request);
	// RFIService
	List<TestFilterDto> getRfiTestsFilter(RfiFilterRequestDto request);

	List<String> getRfiCategoriesFilter(
	        RfiFilterRequestDto request);

	List<QualitySafetyFilterDto> getQualitySafetyFilter(
	        RfiFilterRequestDto request);


	List<RfiDescriptionDTO> getRfiTypeDescriptionsByActivity(
	        List<String> activity,
	        String rfiType,
	        Long materialId
	);
	
	List<ContractInfoProjection> getContractorRepresentatives();
	
    boolean canCreateRfi(
            String userId,
            String rfiCategory
    );

    boolean isCategoryViewOnly(
            String userId,
            String rfiCategory
    );

	RFI create(RFI_DTO  rfi, RfiCategory category);
	
	
	List<RfiListRfiCategoryBased> getRfiCategoryBasedList(
	        RfiCategory category,
	        String userId,
	        String userRole,
	        String userType,
	        String userDepartment
	);
	
	
	Optional<RFI> getByIdAndCategory(Long id, RfiCategory category);
    RFI update(Long id, RFI_DTO dto, RfiCategory category);

    Map<String, Integer> getLayerRangeForStructureType(String structureType);

    List<InspectionItemProjection> getInspectionItems();
    
    List<InspectionSubCategoryProjection> getAllMaterials();
    
    List<InspectionSubCategoryProjection> getMaterialsByItemId(Integer itemId);
    
    List<InspectionTypeProjection> getInspectionTypes();

    List<RfiDescriptionDTO> getRfiDescriptionsByCategory(
            String rfiCategory,
            String materialId
    );
    
	List<InspectionSubCategoryProjection> getMaterialsByIds(List<Integer> ids);

	Map<String, Object> getScopeForChainageActivity(String structureType, String chainageFrom, String chainageTo, Integer layer);
    
	List<EngineerUserDTO> getEngineersForRfiCategory(
	        String rfiCategory,
	        String contractId
	);
	BulkSubmissionResult processBulkSubmission(String Submitter);
	
	List<UserDTO> getWorkInspectionRepresentatives(String contractId);

	List<UserDTO> getMaterialInspectionRepresentatives(String contractId);

	List<UserDTO> getQualityOrSafetyInspectionRepresentatives(String contractId);
	
	String reopenRfi(
	        Long rfiId,
	        String senderUserId,
	        String senderUserName,
	        String reason
	);
	
	boolean hasReopenAccess(String userId);
	public Object getBoqItems(String contractId);


}