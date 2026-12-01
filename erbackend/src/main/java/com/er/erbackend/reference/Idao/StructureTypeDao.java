package com.er.erbackend.reference.Idao;

import java.util.List;

import com.er.erbackend.reference.model.Safety;
import com.er.erbackend.reference.model.TrainingType;

public interface StructureTypeDao {
	
	public List<Safety> getStructureTypesList() throws Exception;

	public boolean addStructureType(Safety obj) throws Exception;

	public TrainingType getStructureTypeDetails(TrainingType obj) throws Exception;

	public boolean updateStructureType(TrainingType obj) throws Exception;

	public boolean deleteStructureType(TrainingType obj) throws Exception;

}
