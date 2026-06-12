package com.swr.swrbackend.reference.Idao;

import java.util.List;

import com.swr.swrbackend.reference.model.Safety;
import com.swr.swrbackend.reference.model.TrainingType;

public interface GeneralStatusDao {
	
	public List<Safety> getGeneralStatusList() throws Exception;

	public boolean addGeneralStatus(Safety obj) throws Exception;

	public TrainingType getGeneralStatusDetails(TrainingType obj) throws Exception;

	public boolean updateGeneralStatus(TrainingType obj) throws Exception;

	public boolean deleteGeneralStatus(TrainingType obj) throws Exception;

}
