package com.er.erbackend.reference.IMPLservice;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.er.erbackend.DTO.Safety;
import com.er.erbackend.reference.Idao.IssueStatusDao;
import com.er.erbackend.reference.Iservice.IssueStatusService;
import com.er.erbackend.reference.model.TrainingType;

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
