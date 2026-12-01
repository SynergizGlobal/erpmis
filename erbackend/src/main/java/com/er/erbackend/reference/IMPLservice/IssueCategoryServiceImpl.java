package com.er.erbackend.reference.IMPLservice;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.er.erbackend.DTO.Safety;
import com.er.erbackend.reference.Idao.IssueCategoryDao;
import com.er.erbackend.reference.Iservice.IssueCategoryService;
import com.er.erbackend.reference.model.TrainingType;

@Service
public class IssueCategoryServiceImpl implements IssueCategoryService{

	@Autowired
	IssueCategoryDao dao;

	@Override
	public List<Safety> getIssueCategoryList() throws Exception {
		return dao.getIssueCategoryList();
	}

	@Override
	public boolean addIssueCategory(Safety obj) throws Exception {
		return dao.addIssueCategory(obj);
	}

	@Override
	public TrainingType getIssueCategoryDetails(TrainingType obj) throws Exception {
		return dao.getIssueCategoryDetails(obj);
	}
	
    @Transactional(rollbackFor = Exception.class)
	@Override
	public boolean updateIssueCategory(TrainingType obj) throws Exception {
		return dao.updateIssueCategory(obj);
	}

	@Override
	public boolean deleteIssueCategory(TrainingType obj) throws Exception {
		return dao.deleteIssueCategory(obj);
	}
}
