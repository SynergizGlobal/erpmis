package com.swr.swrbackend.repo;

import java.util.List;

import com.swr.swrbackend.DTO.OverviewDashboard;

public interface INavRepository {

	List<OverviewDashboard> getNavMenu(OverviewDashboard obj) throws Exception;

}
