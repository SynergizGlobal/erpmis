package com.er.erbackend.reference.IMPLservice;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.er.erbackend.reference.Idao.DesignResponsibleExecutivesDao;
import com.er.erbackend.reference.Iservice.DesignResponsibleExecutivesService;
import com.er.erbackend.reference.model.TrainingType;
@Service
public class DesignResponsibleExecutivesServiceImpl implements DesignResponsibleExecutivesService{


	@Autowired
	DesignResponsibleExecutivesDao dao;

	@Override
	public List<TrainingType> getExecutivesDetails(TrainingType obj) throws Exception {
		return dao.getExecutivesDetails(obj);
	}

	@Override
	public boolean addDesignExecutives(TrainingType obj) throws Exception {
		return dao.addDesignExecutives(obj);
	}

	@Override
	public boolean updateDesignExecutives(TrainingType obj) throws Exception {
		return dao.updateDesignExecutives(obj);
	}

	@Override
	public List<TrainingType> getProjectDetails(TrainingType obj) throws Exception {
		return dao.getProjectDetails(obj);
	}

	@Override
	public List<TrainingType> getUsersDetails(TrainingType obj) throws Exception {
		return dao.getUsersDetails(obj);
	}
	
}
