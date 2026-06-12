package com.swr.swrbackend.reference.IMPLservice;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.swr.swrbackend.reference.Idao.LeftMenuDao;
import com.swr.swrbackend.reference.Iservice.LeftMenuService;
import com.swr.swrbackend.reference.model.TrainingType;

@Service
public class LeftMenuServiceImpl implements LeftMenuService{
	
	@Autowired
	LeftMenuDao dao;

	@Override
	public List<TrainingType> getLeftMenuList(TrainingType obj) throws Exception {
		return dao.getLeftMenuList(obj);
	}

	@Override
	public List<TrainingType> getStatusFilterList(TrainingType obj) throws Exception {
		return dao.getStatusFilterList(obj);
	}

	@Override
	public List<TrainingType> getParentFilterList(TrainingType obj) throws Exception {
		return dao.getParentFilterList(obj);
	}

	@Override
	public boolean addLeftMenu(TrainingType obj) throws Exception {
		return dao.addLeftMenu(obj);
	}

	@Override
	public boolean updateLeftMenu(TrainingType obj) throws Exception {
		return dao.updateLeftMenu(obj);
	}

	@Override
	public boolean deleteLeftMenu(TrainingType obj) throws Exception {
		return dao.deleteLeftMenu(obj);
	}

	@Override
	public List<TrainingType> getParentList() throws Exception {
		return dao.getParentList();
	}

	@Override
	public List<TrainingType> getStatusList() throws Exception {
		return dao.getStatusList();
	}
	
	@Override
	public List<TrainingType> getLeftMenuFilters(String menuId, String subMenuId) throws Exception {
	    try {
	        return dao.getLeftMenuFilters(menuId, subMenuId);
	    } catch (Exception e) {
	        throw new Exception(e);
	    }
	}
	
	    @Override
	    public boolean saveLeftMenuFilters(List<TrainingType> filters, String userId) throws Exception {
	        boolean flag = false;
	        try {
	            flag = dao.saveLeftMenuFilters(filters, userId);
	        } catch (Exception e) {
	            throw new Exception(e);
	        }
	        return flag;
	    }

}
