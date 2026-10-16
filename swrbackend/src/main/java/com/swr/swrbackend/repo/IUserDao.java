package com.swr.swrbackend.repo;

import java.util.List;
import java.util.Optional;

import com.swr.swrbackend.DTO.Contract;
import com.swr.swrbackend.DTO.LandAcquisition;
import com.swr.swrbackend.DTO.OrganizationDTO;
import com.swr.swrbackend.DTO.RandRMain;
import com.swr.swrbackend.DTO.RfiPermissionDTO;
//import com.swr.swrbackend.DTO.RfiPermissionDTO;
import com.swr.swrbackend.DTO.Risk;
import com.swr.swrbackend.DTO.Structure;
import com.swr.swrbackend.DTO.User;
//import com.swr.swrbackend.entity.User;
import com.swr.swrbackend.DTO.UtilityShifting;
import com.swr.swrbackend.reference.model.TrainingType;

public interface IUserDao {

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

	List<LandAcquisition> getLandList(User obj) throws Exception;

	List<UtilityShifting> getUtilityList(User obj) throws Exception;

	List<RandRMain> getRRList(User obj) throws Exception;

	String addUser(User obj) throws Exception;

	User getUser(User obj) throws Exception;

	boolean updateUser(User obj) throws Exception;

	boolean deleteUser(User obj) throws Exception;

	List<User> getUsersExportList(User user) throws Exception;

	List<User> getReportingToUserId(String reporting_to_id_srfk) throws Exception;

	int uploadUsers(List<User> usersList) throws Exception;
	
 public List<com.swr.swrbackend.entity.User> findByUserNameContainingIgnoreCase(String userName);

 List<User> getModuleList(User obj) throws Exception;

 public Optional<com.swr.swrbackend.entity.User> findById(String userId);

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


}
