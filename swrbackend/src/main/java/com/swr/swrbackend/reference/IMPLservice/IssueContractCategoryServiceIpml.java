package com.swr.swrbackend.reference.IMPLservice;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.swr.swrbackend.reference.Idao.IssueContractCategoryDao;
import com.swr.swrbackend.reference.Iservice.IssueContractCategoryService;
import com.swr.swrbackend.reference.model.TrainingType;

@Service
public class IssueContractCategoryServiceIpml implements IssueContractCategoryService{
	@Autowired
	IssueContractCategoryDao dao;

	@Override
	public List<TrainingType> getContractTypeDetails(TrainingType obj) throws Exception {
		return dao.getContractTypeDetails(obj);
	}

	@Override
	public List<TrainingType> gtIssueCategoryDetails(TrainingType obj) throws Exception {
		return dao.gtIssueCategoryDetails(obj);
	}

	@Override
	public List<TrainingType> getIssueContractCategory(TrainingType obj) throws Exception {
		return dao.getIssueContractCategory(obj);
	}

	@Override
	public boolean addIssueContractCategory(TrainingType obj) throws Exception {
		return dao.addIssueContractCategory(obj);
	}

	@Override
	public boolean updateIssueContractCategory(TrainingType obj) throws Exception {
		return dao.updateIssueContractCategory(obj);
	}

	@Override
	public boolean deleteIssueContractCategory(TrainingType obj) throws Exception {
		return dao.deleteIssueContractCategory(obj);
	}

	@Override
	public List<TrainingType> getContarctCategory(TrainingType obj) throws Exception {
		return dao.getContarctCategory(obj);
	}
}
