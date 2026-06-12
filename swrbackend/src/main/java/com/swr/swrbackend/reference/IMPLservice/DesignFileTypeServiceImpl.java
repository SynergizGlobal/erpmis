package com.swr.swrbackend.reference.IMPLservice;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.swr.swrbackend.reference.Idao.DesignFileTypeDao;
import com.swr.swrbackend.reference.Iservice.DesignFileTypeService;
import com.swr.swrbackend.reference.model.TrainingType;
@Service
public class DesignFileTypeServiceImpl implements DesignFileTypeService{


	@Autowired
	DesignFileTypeDao dao;

	@Override
	public TrainingType getDesignFileTypeDetails(TrainingType obj) throws Exception {
		return dao.getDesignFileTypeDetails(obj);
	}

	@Override
	public boolean addDesignFileType(TrainingType obj) throws Exception {
		return dao.addDesignFileType(obj);
	}

	@Override
	public boolean updateDesignFileType(TrainingType obj) throws Exception {
		return dao.updateDesignFileType(obj);
	}

	@Override
	public boolean deleteDesignFileType(TrainingType obj) throws Exception {
		return dao.deleteDesignFileType(obj);
	}
}
