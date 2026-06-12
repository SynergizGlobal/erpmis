package com.swr.swrbackend.reference.IMPLservice;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.swr.swrbackend.reference.Idao.LandResponsibleExecutivesDao;
import com.swr.swrbackend.reference.Iservice.LandResponsibleExecutivesService;
import com.swr.swrbackend.reference.model.TrainingType;
@Service
public class LandResponsibleExecutivesServiceImpl implements LandResponsibleExecutivesService{


	@Autowired
	LandResponsibleExecutivesDao dao;

	@Override
	public List<TrainingType> getExecutivesDetails(TrainingType obj) throws Exception {
		return dao.getExecutivesDetails(obj);
	}

	@Override
	public boolean addLandAcquisitionExecutives(TrainingType obj) throws Exception {
		return dao.addLandAcquisitionExecutives(obj);
	}

	@Override
	public boolean updateLandAcquisitionExecutives(TrainingType obj) throws Exception {
		return dao.updateLandAcquisitionExecutives(obj);
	}

	@Override
	public List<TrainingType> getProjectDetails(TrainingType obj) throws Exception {
		return dao.getProjectDetails(obj);
	}
}
