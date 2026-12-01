package com.er.erbackend.reference.Iservice;

import java.util.List;

import com.er.erbackend.reference.model.Safety;
import com.er.erbackend.reference.model.TrainingType;

public interface ExecutionStatusService {

	public List<Safety> getExecutionStatusList() throws Exception;

	public boolean addExecutionStatus(TrainingType obj) throws Exception;

	public TrainingType getExecutionStatusDetails(TrainingType obj) throws Exception;

	public boolean updateExecutionStatus(TrainingType obj) throws Exception;

	public boolean deleteExecutionStatus(TrainingType obj) throws Exception;
}
