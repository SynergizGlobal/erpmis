package com.er.erbackend.repo;

import com.er.erbackend.DTO.ExtractionDtos.AlignmentView;
import com.er.erbackend.DTO.ExtractionDtos.KpiCard;
import com.er.erbackend.DTO.ExtractionDtos.ScurveView;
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

	/* ---------- Execution Overview page ---------- */

	List<KpiCard> getExecutionKpi(String projectId);

	ScurveView getExecutionScurve(String projectId);

	AlignmentView getExecutionAlignment(String projectId);

}