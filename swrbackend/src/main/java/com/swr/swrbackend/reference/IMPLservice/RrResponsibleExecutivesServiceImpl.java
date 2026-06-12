package com.swr.swrbackend.reference.IMPLservice;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.swr.swrbackend.reference.Idao.RrResponsibleExecutivesDao;
import com.swr.swrbackend.reference.Iservice.RrResponsibleExecutivesService;
import com.swr.swrbackend.reference.model.TrainingType;

@Service
public class RrResponsibleExecutivesServiceImpl implements RrResponsibleExecutivesService{
	@Autowired
	RrResponsibleExecutivesDao dao;
	@Override
	public List<TrainingType> getUsersDetails(TrainingType obj) throws Exception {
		return dao.getUsersDetails(obj);
	}
	
}