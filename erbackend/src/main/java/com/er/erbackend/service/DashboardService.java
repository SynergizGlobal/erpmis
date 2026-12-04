package com.er.erbackend.service;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.er.erbackend.DTO.Dashboard;
import com.er.erbackend.DTO.DashboardMenuDTO;
import com.er.erbackend.DTO.Project;
import com.er.erbackend.entity.User;
import com.er.erbackend.repo.IDashboardRepository;
@Service
public class DashboardService implements IDashboardService {

    @Autowired
    private IDashboardRepository dashboardRepository;

    @Override
    public List<Dashboard> getDashboardsList(String dashboardType, User user) {
        return dashboardRepository.getDashboardsList(dashboardType, user);
    }

    @Override
    public List<DashboardMenuDTO> getActiveMenuItems() {
        return dashboardRepository.getActiveMenuItems();
    }
    
    @Override
    public List<DashboardMenuDTO> getDashboardLink(String levelType, String menuName) {
        return dashboardRepository.getDashboardLink(levelType,menuName);
    }

	@Override
	public List<Project> getDailyProgressReport(String fromDate, String toDate, String projectId) {
		 return dashboardRepository.getDailyProgressReport(fromDate, toDate, projectId);
	}

}
