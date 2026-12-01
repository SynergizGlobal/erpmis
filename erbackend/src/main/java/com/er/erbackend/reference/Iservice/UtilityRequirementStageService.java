package com.er.erbackend.reference.Iservice;

import java.util.List;

import com.er.erbackend.reference.model.Safety;

public interface UtilityRequirementStageService {
	
	public List<Safety> getUtilityRequirementStagesList() throws Exception;
	public Safety getUtilityRequirementStagesList(Safety obj) throws Exception;

	public boolean addUtilityRequirementStage(Safety obj) throws Exception;
	public boolean updateUtilityRequirementStage(Safety obj) throws Exception;
	public boolean deleteUtilityRequirementStage(Safety obj) throws Exception;

}