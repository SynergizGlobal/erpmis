package com.er.erbackend.service;

import java.util.List;
import java.util.Optional;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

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
import com.er.erbackend.repo.IUserDao;

import jakarta.transaction.Transactional;

@Service
public class UserService implements IUserService {

	@Autowired
	private IUserDao userDoaService;
	
	
	@Override
	public String getRoleCode(String userRoleNameFk) {
		// TODO Auto-generated method stub
		return userDoaService.getRoleCode(userRoleNameFk);
	}
	@Override
	public List<User> getUserTypesFilter(User obj) throws Exception {
		// TODO Auto-generated method stub
		return userDoaService.getUserTypesFilter(obj);
	}
	@Override
	public List<User> getUserRolesFilter(User obj) throws Exception {
		// TODO Auto-generated method stub
		return userDoaService.getUserRolesFilter(obj);
	}
	@Override
	public List<User> getUserDepartmentsFilter(User obj) throws Exception {
		// TODO Auto-generated method stub
		return userDoaService.getUserDepartmentsFilter(obj);
	}
	@Override
	public List<User> getUserReportingToListFilter(User obj) throws Exception {
		// TODO Auto-generated method stub
		return userDoaService.getUserReportingToListFilter(obj);
	}
	@Override
	public List<User> getStructuresByContractId(User obj) throws Exception {
		// TODO Auto-generated method stub
		return userDoaService.getStructuresByContractId(obj);
	}
	@Override
	public List<User> getUsersList(User obj) throws Exception {
		// TODO Auto-generated method stub
		return userDoaService.getUsersList(obj);
	}
	@Override
	public String checkPMISKeyAvailability(User obj) throws Exception {
		// TODO Auto-generated method stub
		return userDoaService.checkPMISKeyAvailability(obj);
	}
	@Override
	public List<User> getUserReportingToList(User obj) throws Exception {
		// TODO Auto-generated method stub
		return userDoaService.getUserReportingToList(obj);
	}
	@Override
	public List<User> getUserRoles() throws Exception {
		// TODO Auto-generated method stub
		return userDoaService.getUserRoles();
	}
	@Override
	public List<User> getUserTypes() throws Exception {
		// TODO Auto-generated method stub
		return userDoaService.getUserTypes();
	}
	@Override
	public List<User> getUserDepartments() throws Exception {
		// TODO Auto-generated method stub
		return userDoaService.getUserDepartments();
	}
	@Override
	public List<User> getPmisKeys() throws Exception {
		// TODO Auto-generated method stub
		return userDoaService.getPmisKeys();
	}
	@Override
	public List<User> getModuleSList(User obj) throws Exception {
		// TODO Auto-generated method stub
		return userDoaService.getModuleSList(obj);
	}
	@Override
	public List<Contract> getContractsList(User obj) throws Exception {
		// TODO Auto-generated method stub
		return userDoaService.getContractsList(obj);
	}
	@Override
	public List<Structure> getStructuresList(User obj) throws Exception {
		// TODO Auto-generated method stub
		return userDoaService.getStructuresList(obj);
	}
	@Override
	public List<Risk> getRiskList(User obj) throws Exception {
		// TODO Auto-generated method stub
		return userDoaService.getRiskList(obj);
	}
	@Override
	public List<LandAcquisition> getLandListFromProject(User obj) throws Exception {
		// TODO Auto-generated method stub
		return userDoaService.getLandListFromProject(obj);
	}
	@Override
	public List<UtilityShifting> getUtilityListFromProject(User obj) throws Exception {
		// TODO Auto-generated method stub
		return userDoaService.getUtilityListFromProject(obj);
	}
	@Override
	public List<RandRMain> getRRList(User obj) throws Exception {
		// TODO Auto-generated method stub
		return userDoaService.getRRList(obj);
	}
	@Override
	@Transactional
	public String addUser(User obj) throws Exception {
		// TODO Auto-generated method stub
		return userDoaService.addUser(obj);
	}
	@Override
	public User getUser(User obj) throws Exception {
		// TODO Auto-generated method stub
		return userDoaService.getUser(obj);
	}
	@Override
	@Transactional
	public boolean updateUser(User obj) throws Exception {
		// TODO Auto-generated method stub
		return userDoaService.updateUser(obj);
	}
	@Override
	public boolean deleteUser(User obj) throws Exception {
		// TODO Auto-generated method stub
		return userDoaService.deleteUser(obj);
	}
	@Override
	public List<User> getUsersExportList(User user) throws Exception {
		// TODO Auto-generated method stub
		return userDoaService.getUsersExportList(user);
	}
	@Override
	public List<User> getReportingToUserId(String reporting_to_id_srfk) throws Exception {
		// TODO Auto-generated method stub
		return userDoaService.getReportingToUserId(reporting_to_id_srfk);
	}
	@Override
	public int uploadUsers(List<User> usersList) throws Exception {
		// TODO Auto-generated method stub
		return userDoaService.uploadUsers(usersList);
	}
	@Override

    public List<UserSearchDto> searchUsers(String query) {
        return userDoaService.findByUserNameContainingIgnoreCase(query)
                .stream()
                .map(user -> new UserSearchDto(user.getUserName(), user.getEmailId(), user.getUserId()))
                .toList();
    }

	@Override
	public List<User> getModuleList(User obj) throws Exception {
		return userDoaService.getModuleList( obj);
	}
	
	@Override
	public Optional<com.er.erbackend.entity.User> findById(String userId) {
        return userDoaService.findById(userId);
    }
	@Override
	public List<User> getContractors() throws Exception {
		return userDoaService.getContractors();
	}

	@Override
	public void saveRfiPermissions(
	        String userId,
	        String[] rfiTypes,
	        String[] rfiCreate,
	        String[] rfiInspect,
	        String[] rfiVerify,
	        String[] rfiValidate,
	        String[] rfiValidateType,
	        String[] rfiView,
	        String[] rfiContractScope
	) throws Exception {

	    userDoaService.saveRfiPermissions(
	            userId,
	            rfiTypes,
	            rfiCreate,
	            rfiInspect,
	            rfiVerify,
	            rfiValidate,
	            rfiValidateType,
	            rfiView,
	            rfiContractScope
	    );
	}
	
	@Override
	public List<RfiPermissionDTO> getRfiPermissions(String user_id) {
		return userDoaService.getRfiPermissions(user_id);
	}
	
	@Override
	public List<TrainingType> getApprovalAuthorityList() throws Exception {
	    return userDoaService.getApprovalAuthorityList();
	}
	
	@Override
	public List<OrganizationDTO> getOrganizationListUserForm() throws Exception {
	    return userDoaService.getOrganizationListUserForm();
	}
	
	
	@Override
	public List<StructureContractsDTO> getStructurePermissionContracts()
	        throws Exception {

	    return userDoaService.getStructurePermissionContracts();
	}

	@Override
	public List<StructureTypesDTO> getStructureTypesByContractId(String contractId)
	        throws Exception {

	    return userDoaService.getStructureTypesByContractId(contractId);
	}

	@Override
	public List<StructuresDTO> getStructuresByContractAndType(
	        StructureFilterDTO filterDTO) throws Exception {

	    return userDoaService.getStructuresByContractAndType(filterDTO);
	}
	
	@Override
	public void saveUserReportPermissions(
	        String userId,
	        String userType,
	        String userRole,
	        String[] reportIds) throws Exception {

		userDoaService.saveUserReportPermissions(
	        userId, userType, userRole, reportIds
	    );
	}

	@Override
	public List<String> getUserReportPermissions(String userId) throws Exception {
	    return userDoaService.getUserReportPermissions(userId);
	}

	@Override
	public List<Report> getAvailableReportsForUserForm() throws Exception {
	    return userDoaService.getAvailableReportsForUserForm();
	}
}
