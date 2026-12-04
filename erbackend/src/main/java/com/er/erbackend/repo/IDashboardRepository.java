package com.er.erbackend.repo;

import java.util.List;

import com.er.erbackend.DTO.Dashboard;
import com.er.erbackend.DTO.DashboardMenuDTO;
import com.er.erbackend.DTO.Project;
import com.er.erbackend.entity.User;

public interface IDashboardRepository {

	List<Dashboard> getDashboardsList(String dashboardType, User user);

	 List<DashboardMenuDTO> getActiveMenuItems();

	 List<DashboardMenuDTO> getDashboardLink(String levelType, String menuName);
	 
	 List<Project> getDailyProgressReport(String fromDate, String toDate, String projectId);

}
