package com.swr.swrbackend.service;

import java.util.List;

import com.swr.swrbackend.DTO.OverviewDashboard;

public interface INavService {

	List<OverviewDashboard> getNavMenu(OverviewDashboard obj) throws Exception;

}
