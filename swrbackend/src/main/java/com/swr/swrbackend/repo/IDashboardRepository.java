package com.swr.swrbackend.repo;

import java.util.List;

import com.swr.swrbackend.DTO.Dashboard;
import com.swr.swrbackend.DTO.DashboardMenuDTO;
import com.swr.swrbackend.DTO.Project;
import com.swr.swrbackend.entity.User;

public interface IDashboardRepository {

	List<Dashboard> getDashboardsList(String dashboardType, User user);

	 List<DashboardMenuDTO> getActiveMenuItems();

	 List<DashboardMenuDTO> getDashboardLink(String levelType, String menuName);
	 
	 List<Project> getDailyProgressReport(String date,String projectId);

}
