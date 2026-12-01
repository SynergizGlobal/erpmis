package com.er.erbackend.reference.IMPLservice;


import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.er.erbackend.reference.Idao.UtilityResponsibleExecutivesDao;
import com.er.erbackend.reference.Iservice.UtilityResponsibleExecutivesService;
import com.er.erbackend.reference.model.TrainingType;


@Service
public class UtilityResponsibleExecutivesServiceImpl implements UtilityResponsibleExecutivesService{
	@Autowired
	 UtilityResponsibleExecutivesDao dao;

	@Override
	public List<TrainingType> getExecutivesDetails(TrainingType obj) throws Exception {
		return dao.getExecutivesDetails(obj);
	}

	@Override
	public boolean addUtilityShiftingExecutives(TrainingType obj) throws Exception {
		return dao.addUtilityShiftingExecutives(obj);
	}

	@Override
	public boolean updateUtilityShiftingExecutives(TrainingType obj) throws Exception {
		return dao.updateUtilityShiftingExecutives(obj);
	}

	@Override
	public List<TrainingType> getProjectDetails(TrainingType obj) throws Exception {
		return dao.getProjectDetails(obj);
	}
}
