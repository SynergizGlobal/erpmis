package com.swr.swrbackend.reference.IMPLservice;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.swr.swrbackend.DTO.Safety;
import com.swr.swrbackend.reference.Idao.IssueStatusDao;
import com.swr.swrbackend.reference.Iservice.IssueStatusService;
import com.swr.swrbackend.reference.model.TrainingType;

@Service
public class IssueStatusServiceImpl implements IssueStatusService{
	@Autowired
	IssueStatusDao dao;

	@Override
	public List<Safety> getIssueStatusList() throws Exception {
		return dao.getIssueStatusList();
	}

	@Override
	public boolean addIssueStatus(Safety obj) throws Exception {
		return dao.addIssueStatus(obj);
	}

	@Override
	public TrainingType getIssueStatusDetails(TrainingType obj) throws Exception {
		return dao.getIssueStatusDetails(obj);
	}

	@Override
	public boolean updateIssueStatus(TrainingType obj) throws Exception {
		return dao.updateIssueStatus(obj);
	}

	@Override
	public boolean deleteIssueStatus(TrainingType obj) throws Exception {
		return dao.deleteIssueStatus(obj);
	}
}
