package com.er.erbackend.repo;

import java.util.List;

import com.er.erbackend.DTO.OverviewDashboard;

public interface INavRepository {

	List<OverviewDashboard> getNavMenu(OverviewDashboard obj) throws Exception;

}
