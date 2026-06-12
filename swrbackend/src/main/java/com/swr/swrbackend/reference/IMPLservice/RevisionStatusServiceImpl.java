package com.swr.swrbackend.reference.IMPLservice;

import java.util.List;


import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.swr.swrbackend.reference.Idao.RevisionStatusDao;
import com.swr.swrbackend.reference.Iservice.RevisionStatusService;
import com.swr.swrbackend.reference.model.Risk;
import com.swr.swrbackend.reference.model.TrainingType;

@Service
public class RevisionStatusServiceImpl implements RevisionStatusService{

	@Autowired
	RevisionStatusDao dao;

	@Override
	public List<Risk> getRevisionStatusList() throws Exception {
		return dao.getRevisionStatusList();
	}

	@Override
	public boolean addRevisionStatus(Risk obj) throws Exception {
		return dao.addRevisionStatus(obj);
	}

	@Override
	public TrainingType getRevisionStatusDetails(TrainingType obj) throws Exception {
		return dao.getRevisionStatusDetails(obj);
	}

	@Override
	public boolean updateRevisionStatus(TrainingType obj) throws Exception {
		return dao.updateRevisionStatus(obj);
	}

	@Override
	public boolean deleteRevisionStatus(TrainingType obj) throws Exception {
		return dao.deleteRevisionStatus(obj);
	}
}
