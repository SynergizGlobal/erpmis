package com.swr.swrbackend.reference.IMPLservice;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.swr.swrbackend.reference.Idao.IssueCategoryTitleDao;
import com.swr.swrbackend.reference.Iservice.IssueCategoryTitleService;
import com.swr.swrbackend.reference.model.TrainingType;
@Service
public class IssueCategoryTitleServiceImpl implements IssueCategoryTitleService{
	
	@Autowired
	IssueCategoryTitleDao dao;

	@Override
	public List<TrainingType> gtIssueCategoryDetails(TrainingType obj) throws Exception {
		return dao.gtIssueCategoryDetails(obj);
	}

	@Override
	public List<TrainingType> getIssueCategoryTitle(TrainingType obj) throws Exception {
		return dao.getIssueCategoryTitle(obj);

	}

	@Override
	public boolean addIssueCategoryTitle(TrainingType obj) throws Exception {
		return dao.addIssueCategoryTitle(obj);

	}

	@Override
	public boolean updateIssueCategoryTitle(TrainingType obj) throws Exception {
		return dao.updateIssueCategoryTitle(obj);

	}

	@Override
	public boolean deleteIssueCategoryTitle(TrainingType obj) throws Exception {
		return dao.deleteIssueCategoryTitle(obj);

	}

	@Override
	public List<TrainingType> getTitles(TrainingType obj) throws Exception {
		return dao.getTitles(obj);
	}
}
