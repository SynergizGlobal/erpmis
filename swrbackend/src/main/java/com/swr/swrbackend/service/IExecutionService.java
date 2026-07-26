package com.swr.swrbackend.service;

import java.util.List;

import com.swr.swrbackend.DTO.ExecutionProgress;
import com.swr.swrbackend.DTO.StripChart;

public interface IExecutionService {

	List<ExecutionProgress> getExecutionProgress(String projectId);

	String getProjectName(String projectId);

	String getContractName(String contractId);

	List<ExecutionProgress> getContractsList(String projectId) throws Exception;

	String getContractorName(String contractId);

	List<StripChart> getSitePhotosDisplay(String projectId);
}
