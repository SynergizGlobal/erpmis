package com.swr.swrbackend.reference.Iservice;

import java.util.List;

import com.swr.swrbackend.reference.model.TrainingType;


public interface DesignResponsibleExecutivesService {

	List<TrainingType> getExecutivesDetails(TrainingType obj) throws Exception;

	boolean addDesignExecutives(TrainingType obj) throws Exception;

	boolean updateDesignExecutives(TrainingType obj) throws Exception;

	List<TrainingType> getProjectDetails(TrainingType obj) throws Exception;
	
	List<TrainingType> getUsersDetails(TrainingType obj) throws Exception;

}
