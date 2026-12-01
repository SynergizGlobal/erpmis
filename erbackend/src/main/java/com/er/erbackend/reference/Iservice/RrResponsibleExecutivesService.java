package com.er.erbackend.reference.Iservice;

import java.util.List;

import com.er.erbackend.reference.model.TrainingType;

public interface RrResponsibleExecutivesService {
	
	
	List<TrainingType> getUsersDetails(TrainingType obj) throws Exception;
	
}