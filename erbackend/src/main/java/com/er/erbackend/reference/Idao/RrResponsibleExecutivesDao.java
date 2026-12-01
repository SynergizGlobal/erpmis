package com.er.erbackend.reference.Idao;

import java.util.List;

import com.er.erbackend.reference.model.TrainingType;

public interface RrResponsibleExecutivesDao {
	
	List<TrainingType> getUsersDetails(TrainingType obj) throws Exception;

}