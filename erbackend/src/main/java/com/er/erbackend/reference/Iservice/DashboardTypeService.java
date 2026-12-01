package com.er.erbackend.reference.Iservice;

import java.util.List;
import java.util.Map;

import com.er.erbackend.reference.model.TrainingType;

public interface DashboardTypeService {

	public List<TrainingType> getDashboardTypesList() throws Exception;

	public boolean addDashboardType(TrainingType obj) throws Exception;
	
	boolean updateDashboardType(Map<String, String> payload) throws Exception;
	
	boolean deleteDashboardType(Map<String, String> payload) throws Exception;


}
