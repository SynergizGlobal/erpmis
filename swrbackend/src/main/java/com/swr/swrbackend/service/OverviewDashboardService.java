package com.swr.swrbackend.service;

import java.util.ArrayList;
import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.swr.swrbackend.DTO.FilterResultDTO;
import com.swr.swrbackend.DTO.OverviewDashboard;
import com.swr.swrbackend.repo.OverviewDashboardRepo;



@Service
public class OverviewDashboardService implements IOverviewDashboardService {
	
	@Autowired
	OverviewDashboardRepo repo;

	@Override
	public List<OverviewDashboard> getLeftNavNodes(OverviewDashboard obj) throws Exception {
		return repo.getLeftNavNodes(obj);
	}
	
	@Override
	public OverviewDashboard getTableauUrl(String dashboardId) throws Exception {
		return repo.getTableauUrl(dashboardId);
	}

	@Override
	public List<OverviewDashboard> getFilters(OverviewDashboard obj) throws Exception {
		return repo.getFilters(obj);
	}
	
	@Override
	public List<OverviewDashboard> getArchiveDates(OverviewDashboard obj) throws Exception {
		return repo.getArchiveDates(obj);
	}	

	@Override
	public List<OverviewDashboard> getFilteredOptions(OverviewDashboard dObj) throws Exception {
		return repo.getFilteredOptions(dObj);
	}
	
	public boolean getDashboardLeftMenuAccess(OverviewDashboard dObj) throws Exception{
		return repo.getDashboardLeftMenuAccess(dObj);
	}

	@Override
	public int getWorkDroneSurveyCount(String work_id) throws Exception {
		return repo.getWorkDroneSurveyCount(work_id);
	}

	@Override
	public List<OverviewDashboard> getContractorRoleWorks(String user_name) throws Exception {
		return repo.getContractorRoleWorks(user_name);
	}

	@Override
	public List<OverviewDashboard> getContractorRoleWorkContracts(String user_name) throws Exception {
		return repo.getContractorRoleWorkContracts(user_name);
	}
	
	 @Override
	    public List<OverviewDashboard> getStructureTypes(String projectId) throws Exception {
	        return repo.getStructureTypes(projectId);
	    }
	 
	 
	 
	 @Override
	 public List<FilterResultDTO> getFiltersForDashboard(OverviewDashboard obj) throws Exception {

	     List<FilterResultDTO> results = new ArrayList<>();

	     // ─── Step 1: Validate inputs ───────────────────────────────────────
	     if (obj == null) {
	         System.err.println("getFiltersForDashboard: obj is null");
	         return results;
	     }

	     if (obj.getDashboard_id() == null || obj.getDashboard_id().trim().isEmpty()) {
	         System.err.println("getFiltersForDashboard: dashboard_id is missing");
	         return results;
	     }

	     if (obj.getProject_id() == null || obj.getProject_id().trim().isEmpty()) {
	         System.err.println("getFiltersForDashboard: project_id is missing");
	         return results;
	     }

	     // ─── Step 2: Fetch filter configs from left_menu_filters table ─────
	     List<OverviewDashboard> filterConfigs = repo.getFilterConfigsByDashboardId(obj);

	     if (filterConfigs == null || filterConfigs.isEmpty()) {
	         System.out.println("getFiltersForDashboard: no filters configured for dashboard_id = "
	             + obj.getDashboard_id());
	         return results;  // return empty list — no filters configured
	     }

	     // ─── Step 3: For each filter config, execute its stored query ──────
	     for (OverviewDashboard config : filterConfigs) {

	         try {

	             String rawQuery = config.getQuery_for_filter_options();

	             // Skip if no query stored
	             if (rawQuery == null || rawQuery.trim().isEmpty()) {
	                 System.err.println("Skipping filter [" + config.getFilter_label_name()
	                     + "]: no query configured");
	                 continue;
	             }

	             // ─── Step 4: Inject project_id into the query ──────────────
	             // Handles all common placeholder formats
	             String finalQuery = rawQuery
	                 .replace(":project_id",    "'" + obj.getProject_id() + "'")
	                 .replace("@project_id",    "'" + obj.getProject_id() + "'")
	                 .replace("${project_id}",  "'" + obj.getProject_id() + "'")
	                 .replace("[project_id]",   "'" + obj.getProject_id() + "'");

	             System.out.println("Executing filter query for ["
	                 + config.getFilter_label_name() + "]: " + finalQuery);

	             // ─── Step 5: Execute query via DAO ─────────────────────────
	             List<OverviewDashboard> options = repo.executeFilterQuery(
	            		    finalQuery, 
	            		    config.getQuery_Type()  
	            		);


	             // ─── Step 6: Build DTO and add to results ──────────────────
	             FilterResultDTO dto = new FilterResultDTO(
	                 config.getFilter_label_name(),
	                 options != null ? options : new ArrayList<>()
	             );

	             results.add(dto);

	             System.out.println("Filter [" + config.getFilter_label_name()
	                 + "] loaded " + (options != null ? options.size() : 0) + " options");

	         } catch (Exception e) {
	             // ─── If one filter fails, log and continue with others ─────
	             System.err.println("Filter query failed for ["
	                 + config.getFilter_label_name() + "]: " + e.getMessage());
	         }
	     }

	     System.out.println("getFiltersForDashboard: returning "
	         + results.size() + " filters for dashboard_id = " + obj.getDashboard_id());

	     return results;
	 }
}
