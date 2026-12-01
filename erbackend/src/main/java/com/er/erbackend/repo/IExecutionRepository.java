package com.er.erbackend.repo;

import com.er.erbackend.DTO.ExecutionProgress;
import com.er.erbackend.DTO.StripChart;

import java.util.List;

public interface IExecutionRepository {
    List<ExecutionProgress> getExecutionProgress(String projectId);

	String getProjectName(String projectId);

	String getContractName(String contractId);

	List<ExecutionProgress> getContractsList(String projectId) throws Exception;

	String getContractorName(String contractId);

	List<StripChart> getSitePhotosDisplay(String projectId);

}
