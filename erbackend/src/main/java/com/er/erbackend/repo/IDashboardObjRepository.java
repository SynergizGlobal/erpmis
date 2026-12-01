package com.er.erbackend.repo;

import java.util.List;

import com.er.erbackend.DTO.DashboardFilterDTO;
import com.er.erbackend.DTO.DashboardObj;

public interface IDashboardObjRepository {
	
    List<DashboardObj> getDashboardNames();
    
    List<DashboardObj> getDashboardList(DashboardFilterDTO filter);
    
	/* List<DashboardObj> getAllDashboards(); */ 

}
