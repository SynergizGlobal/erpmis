package com.er.erbackend.reference.IMPLservice;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.er.erbackend.reference.Idao.RrResponsibleExecutivesDao;
import com.er.erbackend.reference.Iservice.RrResponsibleExecutivesService;
import com.er.erbackend.reference.model.TrainingType;

@Service
public class RrResponsibleExecutivesServiceImpl implements RrResponsibleExecutivesService{
	@Autowired
	RrResponsibleExecutivesDao dao;
	@Override
	public List<TrainingType> getUsersDetails(TrainingType obj) throws Exception {
		return dao.getUsersDetails(obj);
	}
	
}