package com.er.erbackend.reference.Idao;

import java.util.List;

import com.er.erbackend.reference.model.Safety;
import com.er.erbackend.reference.model.TrainingType;

public interface IssuePriorityDao {

	public List<Safety> getIssuePriorityList() throws Exception;

	public boolean addIssuePriority(Safety obj) throws Exception;

	public TrainingType getIssuePriorityDetails(TrainingType obj) throws Exception;

	public boolean updateIssuePriority(TrainingType obj) throws Exception;

	public boolean deleteIssuePriority(TrainingType obj) throws Exception;
}

