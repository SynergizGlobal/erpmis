package com.swr.swrbackend.service;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.swr.swrbackend.DTO.ExecutionProgress;
import com.swr.swrbackend.DTO.StripChart;
import com.swr.swrbackend.repo.IExecutionRepository;

@Service
public class ExecutionService implements IExecutionService {

    @Autowired
    private IExecutionRepository executionRepository;

    @Override
    public List<ExecutionProgress> getExecutionProgress(String projectId) {
        return executionRepository.getExecutionProgress(projectId);
    }

	@Override
	public String getProjectName(String projectId) {
		return executionRepository.getProjectName(projectId);
	}

	@Override
	public String getContractName(String contractId) {
		return executionRepository.getContractName(contractId);
	}

	@Override
	public List<ExecutionProgress> getContractsList(String projectId) throws Exception {
		return executionRepository.getContractsList(projectId);
	}

	@Override
	public String getContractorName(String contractId) {
		return executionRepository.getContractorName(contractId);
	}

	@Override
	public List<StripChart> getSitePhotosDisplay(String projectId) {
		return executionRepository.getSitePhotosDisplay(projectId);
	}

}
