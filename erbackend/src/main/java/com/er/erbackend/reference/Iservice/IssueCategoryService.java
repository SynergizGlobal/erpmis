package com.er.erbackend.reference.Iservice;

import java.util.List;

import com.er.erbackend.DTO.Safety;
import com.er.erbackend.reference.model.TrainingType;

public interface IssueCategoryService {
	
	public List<Safety> getIssueCategoryList() throws Exception;

	public boolean addIssueCategory(Safety obj) throws Exception;

	public TrainingType getIssueCategoryDetails(TrainingType obj) throws Exception;

	public boolean updateIssueCategory(TrainingType obj) throws Exception;

	public boolean deleteIssueCategory(TrainingType obj) throws Exception;

}
