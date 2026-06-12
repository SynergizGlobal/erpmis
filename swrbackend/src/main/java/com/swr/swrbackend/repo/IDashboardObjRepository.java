package com.swr.swrbackend.repo;

import java.util.List;

import com.swr.swrbackend.DTO.DashboardFilterDTO;
import com.swr.swrbackend.DTO.DashboardObj;

public interface IDashboardObjRepository {
	
    List<DashboardObj> getDashboardNames();
    
    List<DashboardObj> getDashboardList(DashboardFilterDTO filter);
    
	/* List<DashboardObj> getAllDashboards(); */ 

}
