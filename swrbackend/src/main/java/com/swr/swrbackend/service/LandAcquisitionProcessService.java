package com.swr.swrbackend.service;

import java.util.List;
import java.util.Map;

import com.swr.swrbackend.DTO.LandAcquisition;
import com.swr.swrbackend.DTO.LandAcquisitionProcess;
import com.swr.swrbackend.entity.Project;

public interface LandAcquisitionProcessService {

    void insertLandAcquisitionProcess(LandAcquisitionProcess process) throws Exception;

    void updateLandAcquisitionProcess(LandAcquisitionProcess process) throws Exception;

	List<LandAcquisitionProcess> getLandAcquisitionList(String project_id, String la_file_type,String searchValue, int start, int length);

	long getLandAcquisitionCount(String project_id, String la_file_type,String searchValue);

	boolean isProjectAlreadyExists(String projectId) throws Exception;
	
	LandAcquisitionProcess getLandAcquisitionById(Long id) throws Exception;
	
	List<Map<String, Object>> getBlockSectionsByProject(String projectId) throws Exception;
}
