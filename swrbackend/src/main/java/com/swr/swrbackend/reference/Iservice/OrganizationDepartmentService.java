package com.swr.swrbackend.reference.Iservice;

import java.util.List;

import com.swr.swrbackend.reference.model.TrainingType;

public interface OrganizationDepartmentService { 
	
    TrainingType getOrganizationDepartmentDetails(TrainingType obj) throws Exception;

    TrainingType getDrawingTypeDetails(TrainingType obj) throws Exception;

    TrainingType getApprovalAuthorityList(TrainingType obj) throws Exception;
    
    TrainingType getDepartmentList(TrainingType obj) throws Exception;
    
    void saveOrganizationDepartment(TrainingType obj) throws Exception;
    
    List<TrainingType> getOrganizationDepartmentMappingList() throws Exception;
    
    int checkOrganizationDepartmentExists(TrainingType obj) throws Exception;
    
    public void updateOrganizationDepartmentMapping(TrainingType obj) throws Exception;

    public void deleteOrganizationDepartmentMapping(TrainingType obj) throws Exception;
}
