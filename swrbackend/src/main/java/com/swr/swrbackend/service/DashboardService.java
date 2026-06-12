package com.swr.swrbackend.service;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.swr.swrbackend.DTO.Dashboard;
import com.swr.swrbackend.DTO.DashboardMenuDTO;
import com.swr.swrbackend.DTO.Project;
import com.swr.swrbackend.entity.User;
import com.swr.swrbackend.repo.IDashboardRepository;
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
	public List<Project> getDailyProgressReport(String date,String projectId) {
		 return dashboardRepository.getDailyProgressReport(date,projectId);
	}

}
