package com.er.erbackend.rfi.service;

import java.util.List;

import com.er.erbackend.rfi.dto.AssignExecutiveRequest;
import com.er.erbackend.rfi.dto.AssignExecutiveResponse;
import com.er.erbackend.rfi.entity.AssignExecutiveLog;

public interface AssignExecutiveService {
	
	boolean saveAssignment(AssignExecutiveLog log);
	
	List<AssignExecutiveResponse> getAssignmentsByContractIds(
            List<String> contractIds);

	List<AssignExecutiveResponse> getAllAssignments();
	
	List<Long> getFilteredOpenedRfiIds(String StructureType,String Structure,String ContractId);

	public void assignExecutives(List<Long> ids, AssignExecutiveRequest request);

	public void assignExecutivesAndSaveLogs(
	        List<Long> rfiIds,
	        AssignExecutiveRequest request,
	        List<AssignExecutiveLog> logs);

	boolean deleteAssignExecutiveLog(Long id);


}
