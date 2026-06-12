package com.swr.swrbackend.reference.Idao;

import java.util.List;

import com.swr.swrbackend.reference.model.TrainingType;

public interface RrResponsibleExecutivesDao {
	
	List<TrainingType> getUsersDetails(TrainingType obj) throws Exception;

}