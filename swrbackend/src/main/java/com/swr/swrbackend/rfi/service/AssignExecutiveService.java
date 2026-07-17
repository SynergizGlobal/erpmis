package com.swr.swrbackend.rfi.service;

import java.util.List;

import com.swr.swrbackend.rfi.dto.AssignExecutiveRequest;
import com.swr.swrbackend.rfi.dto.AssignExecutiveResponse;
import com.swr.swrbackend.rfi.entity.AssignExecutiveLog;

public interface AssignExecutiveService {
	
	boolean saveAssignment(AssignExecutiveLog log);

	List<AssignExecutiveResponse> getAllAssignments();
	
	List<Long> getFilteredOpenedRfiIds(String StructureType,String Structure,String ContractId);

	public void assignExecutives(List<Long> ids, AssignExecutiveRequest request);

	boolean deleteAssignExecutiveLog(String par);


}
