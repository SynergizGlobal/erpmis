package com.er.erbackend.reference.Iservice;

import java.util.List;

import com.er.erbackend.reference.model.Safety;
import com.er.erbackend.reference.model.TrainingType;

public interface GeneralStatusService {
	
	public List<Safety> getGeneralStatusList() throws Exception;

	public boolean addGeneralStatus(Safety obj) throws Exception;

	public TrainingType getGeneralStatusDetails(TrainingType obj) throws Exception;

	public boolean updateGeneralStatus(TrainingType obj) throws Exception;

	public boolean deleteGeneralStatus(TrainingType obj) throws Exception;

}
