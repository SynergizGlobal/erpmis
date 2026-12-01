package com.er.erbackend.reference.Idao;

import java.util.List;

import com.er.erbackend.DTO.Safety;
import com.er.erbackend.reference.model.TrainingType;

public interface IssueStatusDao {

	public List<Safety> getIssueStatusList() throws Exception;

	public boolean addIssueStatus(Safety obj) throws Exception;

	public TrainingType getIssueStatusDetails(TrainingType obj) throws Exception;

	public boolean updateIssueStatus(TrainingType obj) throws Exception;

	public boolean deleteIssueStatus(TrainingType obj) throws Exception;
}
