package com.swr.swrbackend.reference.Iservice;

import java.util.List;

import com.swr.swrbackend.reference.model.TrainingType;

public interface RrResponsibleExecutivesService {
	
	
	List<TrainingType> getUsersDetails(TrainingType obj) throws Exception;
	
}