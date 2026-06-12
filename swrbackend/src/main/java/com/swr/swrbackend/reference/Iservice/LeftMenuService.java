package com.swr.swrbackend.reference.Iservice;

import java.util.List;

import com.swr.swrbackend.reference.model.TrainingType;

public interface LeftMenuService {
	
	List<TrainingType> getLeftMenuList(TrainingType obj) throws Exception;

	List<TrainingType> getStatusFilterList(TrainingType obj) throws Exception;

	List<TrainingType> getParentFilterList(TrainingType obj) throws Exception;

	boolean addLeftMenu(TrainingType obj) throws Exception;

	boolean updateLeftMenu(TrainingType obj) throws Exception;

	boolean deleteLeftMenu(TrainingType obj) throws Exception;

	List<TrainingType> getParentList() throws Exception;

	List<TrainingType> getStatusList() throws Exception;
	
	 List<TrainingType> getLeftMenuFilters(String menuId, String subMenuId) throws Exception;

	 boolean saveLeftMenuFilters(List<TrainingType> filters, String userId) throws Exception;

}
