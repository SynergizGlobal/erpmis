package com.swr.swrbackend.service;

import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.swr.swrbackend.DTO.LandAcquisition;
import com.swr.swrbackend.DTO.LandAcquisitionProcess;
import com.swr.swrbackend.entity.Project;
import com.swr.swrbackend.repo.LandAcquisitionProcessDAO;

@Service
public class LandAcquisitionProcessServiceImpl implements LandAcquisitionProcessService {


    @Autowired
    private LandAcquisitionProcessDAO dao;

    @Override
    public void insertLandAcquisitionProcess(LandAcquisitionProcess process) throws Exception {
        dao.insertLandAcquisitionProcess(process);
    }

    @Override
    public void updateLandAcquisitionProcess(LandAcquisitionProcess process) throws Exception {
        dao.updateLandAcquisitionProcess(process);
    }

	@Override
	public List<LandAcquisitionProcess> getLandAcquisitionList(String project_id, String la_file_type,String searchValue, int start, int length) {
		 return dao.getLandAcquisitionList(project_id,la_file_type,searchValue,  start,  length);
	}

	@Override
	public long getLandAcquisitionCount(String project_id, String la_file_type,String searchValue) {
		return dao.getLandAcquisitionCount(project_id,la_file_type,searchValue);
	}

	@Override
	public boolean isProjectAlreadyExists(String projectId) throws Exception {
		return dao.isProjectAlreadyExists(projectId);
	}
	
	@Override
	public LandAcquisitionProcess getLandAcquisitionById(Long id) throws Exception {
	    return dao.getLandAcquisitionById(id);
	}
	
	@Override
	public List<Map<String, Object>> getBlockSectionsByProject(String projectId) throws Exception {
	    return dao.getBlockSectionsByProject(projectId);
	}

}
