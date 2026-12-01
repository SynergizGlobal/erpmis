package com.er.erbackend.service;

import java.util.List;

import com.er.erbackend.reference.model.TrainingType;

public interface ITemplateUploadService {
	
	List<TrainingType> getTemplatesList() throws Exception;

	boolean uploadTemplate(TrainingType obj) throws Exception;

	boolean deleteTemplate(TrainingType obj) throws Exception;


}
