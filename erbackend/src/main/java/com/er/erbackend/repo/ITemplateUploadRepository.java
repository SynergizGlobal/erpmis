package com.er.erbackend.repo;

import java.util.List;

import com.er.erbackend.reference.model.TrainingType;


public interface ITemplateUploadRepository {
	
	List<TrainingType> getTemplatesList() throws Exception;

	boolean uploadTemplate(TrainingType obj) throws Exception;

	boolean deleteTemplate(TrainingType obj) throws Exception;

}
