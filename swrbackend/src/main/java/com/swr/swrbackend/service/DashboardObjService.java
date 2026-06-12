package com.swr.swrbackend.service;

import java.util.List;

import org.springframework.stereotype.Service;

import com.swr.swrbackend.DTO.DashboardFilterDTO;
import com.swr.swrbackend.DTO.DashboardObj;
import com.swr.swrbackend.repo.DashboardObjRepository;
import com.swr.swrbackend.repo.ModuleRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class DashboardObjService {

	 private final DashboardObjRepository dashboardRepo;
	    private final ModuleRepository moduleRepo;
	
	 public List<DashboardObj> getDashboardNames() {
	        return dashboardRepo.getDashboardNames();
	    }

	    public List<String> getModules() {
	        return moduleRepo.getModules();
	    }
	    
	    
	    public List<DashboardObj> getDashboardList(DashboardFilterDTO f) {
	        return dashboardRepo.getDashboardList(f);
	    }
	    
	    public DashboardObj getDashboardById(String id) {
	        return dashboardRepo.getDashboardById(id);
	    }

	    
	    public int saveDashboard(DashboardObj dto) throws Exception {
	        return dashboardRepo.saveDashboard(dto);
	    }

	    public void updateDashboard(DashboardObj dto) throws Exception {
	    	dashboardRepo.updateDashboard(dto);
	    }

	    public List<DashboardObj> getAllMenus() {
	        return dashboardRepo.findAllMenus(); 
	    }
	    
	    public DashboardObj getMenuAccessById(String menuId) {
	        return dashboardRepo.getMenuAccessById(menuId);
	    }
	    
	    public List<DashboardObj> getParentMenus(String levelType) {
	        return dashboardRepo.findParentMenus(levelType);
	    }

	    public List<DashboardObj> saveDashboardMenu(DashboardObj dto) {

	        int newMenuId;

	        if ("1".equals(dto.getIs_parent())) {
	            newMenuId = dashboardRepo.insertParentMenu(dto);  // ✅ get generated ID
	        } else {
	            if (dto.getParent_menu_id() == null) {
	                throw new IllegalArgumentException("Parent menu ID required for submenu");
	            }
	            newMenuId = dashboardRepo.insertSubMenu(dto);     // ✅ get generated ID
	        }

	        // ✅ NEW — save access same way FormAccessRepository does it
	        dashboardRepo.saveMenuAccess(newMenuId, dto);

	        return dashboardRepo.findParentMenus(dto.getLevel_type());
	    }

		public void updateDashboardMenu(DashboardObj dto) {
		    int updated = dashboardRepo.updateDashboardMenu(dto);
		    if (updated == 0) {
		        throw new RuntimeException("Menu not found or update failed");
		    }
		}
		
		
		public List<DashboardObj> getMenusByUser(
			    String userRole, String userType, String userId
			) {
			    return dashboardRepo.findMenusByUser(userRole, userType, userId);
			}

}
