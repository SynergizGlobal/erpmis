package com.swr.swrbackend.reference.Idao;

import java.util.List;

import com.swr.swrbackend.reference.model.TrainingType;

public interface IssueFileTypeDao {

	List<TrainingType> getIssueFileType(TrainingType obj) throws Exception;

	boolean addIssueFileType(TrainingType obj) throws Exception;

	boolean updateIssueFileType(TrainingType obj) throws Exception;

	boolean deleteIssueFileType(TrainingType obj) throws Exception;

}
