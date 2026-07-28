package com.swr.swrbackend.reference.IMPLservice;

import org.springframework.stereotype.Service;

import com.swr.swrbackend.reference.Idao.OrganizationDepartmentDao;
import com.swr.swrbackend.reference.Iservice.OrganizationDepartmentService;
import com.swr.swrbackend.reference.model.TrainingType;

import java.util.List;
import org.springframework.beans.factory.annotation.Autowired;



@Service
public class OrganizationDepartmentServiceImpl implements OrganizationDepartmentService {

	@Autowired
	OrganizationDepartmentDao dao;
	@Override
	public TrainingType getOrganizationDepartmentDetails(TrainingType obj) throws Exception {
		return dao.getOrganizationDepartmentDetails(obj);
	}
    @Override
    public TrainingType getDrawingTypeDetails(TrainingType obj) throws Exception {
    	return dao.getDrawingTypeDetails(obj);
    }
    
    @Override
    public TrainingType getApprovalAuthorityList(TrainingType obj) throws Exception {

        return dao.getApprovalAuthorityList(obj);
    }
 
    @Override
    public TrainingType getDepartmentList(TrainingType obj) throws Exception {
        return dao.getDepartmentList(obj);
    }
    
    @Override
    public void saveOrganizationDepartment(TrainingType obj) throws Exception {
        dao.saveOrganizationDepartment(obj);

    }
	
    @Override
    public List<TrainingType> getOrganizationDepartmentMappingList() throws Exception {
        return dao.getOrganizationDepartmentMappingList();
    }
    
    @Override
    public int checkOrganizationDepartmentExists(TrainingType obj) throws Exception {
        return dao.checkOrganizationDepartmentExists(obj);
    }
    
    @Override
    public void updateOrganizationDepartmentMapping(TrainingType obj) throws Exception {
        dao.updateOrganizationDepartmentMapping(obj);
    }
     
    @Override
    public void deleteOrganizationDepartmentMapping(TrainingType obj) throws Exception {
        dao.deleteOrganizationDepartmentMapping(obj);
    }
}
