package com.swr.swrbackend.repo;

import com.swr.swrbackend.DTO.ExecutionProgress;
import java.util.List;

public interface IExecutionRepository {
    List<ExecutionProgress> getExecutionProgress(String projectId);

	String getProjectName(String projectId);

	String getContractName(String contractId);

	List<ExecutionProgress> getContractsList(String projectId) throws Exception;

	String getContractorName(String contractId);

}
