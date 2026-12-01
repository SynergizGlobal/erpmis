package com.er.erbackend.reference.Iservice;

import java.util.List;

import com.er.erbackend.reference.model.Risk;
import com.er.erbackend.reference.model.TrainingType;



public interface RevisionStatusService {
	
	public List<Risk> getRevisionStatusList() throws Exception;

	public boolean addRevisionStatus(Risk obj) throws Exception;

	public TrainingType getRevisionStatusDetails(TrainingType obj) throws Exception;

	public boolean updateRevisionStatus(TrainingType obj) throws Exception;

	public boolean deleteRevisionStatus(TrainingType obj) throws Exception;
}
