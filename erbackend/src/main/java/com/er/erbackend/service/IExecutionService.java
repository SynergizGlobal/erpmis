package com.er.erbackend.service;

import java.util.List;

import com.er.erbackend.DTO.ExecutionProgress;
import com.er.erbackend.DTO.StripChart;

public interface IExecutionService {

	List<ExecutionProgress> getExecutionProgress(String projectId);

	String getProjectName(String projectId);

	String getContractName(String contractId);

	List<ExecutionProgress> getContractsList(String projectId) throws Exception;

	String getContractorName(String contractId);

	List<StripChart> getSitePhotosDisplay(String projectId);
}
