package com.er.erbackend.service;

import java.util.List;

import com.er.erbackend.DTO.OverviewDashboard;

public interface INavService {

	List<OverviewDashboard> getNavMenu(OverviewDashboard obj) throws Exception;

}
