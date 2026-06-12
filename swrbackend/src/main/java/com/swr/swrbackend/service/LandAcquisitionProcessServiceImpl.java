package com.swr.swrbackend.service;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.swr.swrbackend.DTO.LandAcquisition;
import com.swr.swrbackend.reference.model.LandAcquisitionProcess;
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
	public List<LandAcquisition> getLandProcessProjectsList(LandAcquisition dObj) throws Exception {
		return dao.getLandProcessProjectsList(dObj);
	}
	
	@Override
	public LandAcquisitionProcess getLandAcquisitionProcessForm(LandAcquisitionProcess obj) {
		return dao.getLandAcquisitionProcessForm(obj);
	}
	
	@Override
	public List<LandAcquisitionProcess> getLandProcessProjectsList(LandAcquisitionProcess obj) throws Exception 
	{
		return dao.getLandProcessProjectsList(obj);
	}
	
	@Override
	public int getTotalLARecords(LandAcquisition obj, String searchParameter) throws Exception {
		return dao.getTotalLARecords(obj,searchParameter);
	}
	
	@Override
	public List<LandAcquisition> getLandAcquisitionProcessList(LandAcquisition obj, int startIndex, int offset,
			String searchParameter) throws Exception {
		return dao.getLandAcquisitionProcessList(obj,startIndex,offset,searchParameter);
	}	

}
