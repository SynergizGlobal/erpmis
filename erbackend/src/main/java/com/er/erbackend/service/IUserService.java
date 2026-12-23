package com.er.erbackend.service;

import java.util.List;
import java.util.Optional;

import com.er.erbackend.DTO.Contract;
import com.er.erbackend.DTO.LandAcquisition;
import com.er.erbackend.DTO.OrganizationDTO;
import com.er.erbackend.DTO.RandRMain;
import com.er.erbackend.DTO.Report;
import com.er.erbackend.DTO.RfiPermissionDTO;
//import com.er.erbackend.DTO.RfiPermissionDTO;
import com.er.erbackend.DTO.Risk;
import com.er.erbackend.DTO.Structure;
import com.er.erbackend.DTO.StructureContractsDTO;
import com.er.erbackend.DTO.StructureFilterDTO;
import com.er.erbackend.DTO.StructureTypesDTO;
import com.er.erbackend.DTO.StructuresDTO;
import com.er.erbackend.DTO.User;
import com.er.erbackend.DTO.UtilityShifting;
import com.er.erbackend.dms.dto.UserSearchDto;
import com.er.erbackend.reference.model.TrainingType;

public interface IUserService {

	String getRoleCode(String userRoleNameFk);

	List<User> getUserTypesFilter(User obj) throws Exception;

	List<User> getUserRolesFilter(User obj) throws Exception;

	List<User> getUserDepartmentsFilter(User obj) throws Exception;

	List<User> getUserReportingToListFilter(User obj) throws Exception;

	List<User> getStructuresByContractId(User obj) throws Exception;

	List<User> getUsersList(User obj) throws Exception;

	String checkPMISKeyAvailability(User obj) throws Exception;

	List<User> getUserReportingToList(User obj) throws Exception;

	List<User> getUserRoles() throws Exception;

	List<User> getUserTypes() throws Exception;

	List<User> getUserDepartments() throws Exception;

	List<User> getPmisKeys() throws Exception;

	List<User> getModuleSList(User obj) throws Exception;

	List<Contract> getContractsList(User obj) throws Exception;

	List<Structure> getStructuresList(User obj) throws Exception;

	List<Risk> getRiskList(User obj) throws Exception;

	//List<LandAcquisition> getLandList(User obj) throws Exception;
	
	List<LandAcquisition> getLandListFromProject(User obj) throws Exception;

	//List<UtilityShifting> getUtilityList(User obj) throws Exception;
	
	List<UtilityShifting> getUtilityListFromProject(User obj) throws Exception;

	List<RandRMain> getRRList(User obj) throws Exception;

	String addUser(User obj) throws Exception;

	User getUser(User obj) throws Exception;

	boolean updateUser(User obj) throws Exception;

	boolean deleteUser(User obj) throws Exception;

	List<User> getUsersExportList(User user) throws Exception;

	List<User> getReportingToUserId(String reporting_to_id_srfk) throws Exception;

	int uploadUsers(List<User> usersList) throws Exception;
	
    public List<UserSearchDto> searchUsers(String query);

	List<User> getModuleList(User obj) throws Exception;

	 public Optional<com.er.erbackend.entity.User> findById(String userId);

	 List<User> getContractors() throws Exception;

	 void saveRfiPermissions(
		        String userId,
		        String[] rfiTypes,
		        String[] rfiCreate,
		        String[] rfiInspect,
		        String[] rfiVerify,
		        String[] rfiValidate,
		        String[] rfiValidateType,
		        String[] rfiView,
		        String[] rfiContractScope
		) throws Exception;

		List<RfiPermissionDTO> getRfiPermissions(String user_id);
		
		List<TrainingType> getApprovalAuthorityList() throws Exception;
		
		List<OrganizationDTO> getOrganizationListUserForm() throws Exception;
		
		List<StructureContractsDTO> getStructurePermissionContracts() throws Exception;

		List<StructureTypesDTO> getStructureTypesByContractId(String contractId) throws Exception;

		List<StructuresDTO> getStructuresByContractAndType(
		        StructureFilterDTO filterDTO) throws Exception;
		
		
		void saveUserReportPermissions(
		        String userId,
		        String userType,
		        String userRole,
		        String[] reportIds
		) throws Exception;

		List<String> getUserReportPermissions(String userId) throws Exception;

		List<Report> getAvailableReportsForUserForm() throws Exception;
	 
}
