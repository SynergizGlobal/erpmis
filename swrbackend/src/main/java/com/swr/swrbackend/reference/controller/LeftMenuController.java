package com.swr.swrbackend.reference.controller;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.apache.log4j.Logger;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.propertyeditors.StringTrimmerEditor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.WebDataBinder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.InitBinder;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestMethod;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseBody;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.ModelAndView;
import org.springframework.web.servlet.mvc.support.RedirectAttributes;

import com.swr.swrbackend.DTO.Form;
import com.swr.swrbackend.constants.PageConstants;
import com.swr.swrbackend.reference.Iservice.LeftMenuService;
import com.swr.swrbackend.reference.model.TrainingType;
import com.swr.swrbackend.service.FormAccessService;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;


@RestController
public class LeftMenuController {
	
	@InitBinder
    public void initBinder(WebDataBinder binder) {
        binder.registerCustomEditor(String.class, new StringTrimmerEditor(true));
    }
	
	Logger logger = Logger.getLogger(LeftMenuController.class);
	
	@Autowired
	LeftMenuService service;
	
	@Autowired
	FormAccessService formsAccessService;	
	
	 @RequestMapping(
		        value = "/ajax/getInitialData",
		        method = { RequestMethod.GET, RequestMethod.POST },
		        produces = MediaType.APPLICATION_JSON_VALUE
		    )
		    public ResponseEntity<Map<String, Object>> getInitialData(@ModelAttribute Form obj) {
		        Map<String, Object> response = new HashMap<>();
		        try {
		            List<TrainingType> parentList = service.getParentList();
		            response.put("parentList", parentList);
		 
		            List<Form> userRoles = formsAccessService.getUserRolesInFormAccess(obj);
		            response.put("user_roles", userRoles);
		 
		            List<Form> userTypes = formsAccessService.getUserTypesInFormAccess(obj);
		            response.put("user_types", userTypes);
		 
		            List<Form> users = formsAccessService.getUsersInFormAccess(obj);
		            response.put("users", users);
		 
		        } catch (Exception e) {
		            e.printStackTrace();
		            logger.error("getInitialData : " + e.getMessage());
		            return ResponseEntity.internalServerError()
		                    .body(Map.of("error", "Failed to load initial data."));
		        }
		        return ResponseEntity.ok(response);
		    }
	 
	 @RequestMapping(
		        value = "/ajax/getLeftMenuList",
		        method = { RequestMethod.GET, RequestMethod.POST },
		        produces = MediaType.APPLICATION_JSON_VALUE
		    )
		    public ResponseEntity<List<TrainingType>> getLeftMenuList(@ModelAttribute TrainingType obj) {
		        List<TrainingType> dataList = null;
		        try {
		            dataList = service.getLeftMenuList(obj);
		        } catch (Exception e) {
		            e.printStackTrace();
		            logger.error("getLeftMenuList : " + e.getMessage());
		            return ResponseEntity.internalServerError().build();
		        }
		        return ResponseEntity.ok(dataList);
		    }
	 
	 @RequestMapping(
		        value = "/ajax/getStatusFilterList",
		        method = { RequestMethod.GET, RequestMethod.POST },
		        produces = MediaType.APPLICATION_JSON_VALUE
		    )
		    public ResponseEntity<List<TrainingType>> getStatusFilterList(@ModelAttribute TrainingType obj) {
		        List<TrainingType> dataList = null;
		        try {
		            dataList = service.getStatusFilterList(obj);
		        } catch (Exception e) {
		            e.printStackTrace();
		            logger.error("getStatusFilterList : " + e.getMessage());
		            return ResponseEntity.internalServerError().build();
		        }
		        return ResponseEntity.ok(dataList);
		    }
	 
	 @RequestMapping(
		        value = "/ajax/getParentFilterList",
		        method = { RequestMethod.GET, RequestMethod.POST },
		        produces = MediaType.APPLICATION_JSON_VALUE
		    )
		    public ResponseEntity<List<TrainingType>> getParentFilterList(@ModelAttribute TrainingType obj) {
		        List<TrainingType> dataList = null;
		        
		        try {
		            dataList = service.getParentFilterList(obj);
		            for (TrainingType t : dataList) {
		                System.out.println("Parent Name = " + t.getParent_name());
		            }
		        } catch (Exception e) {
		            e.printStackTrace();
		            logger.error("getParentFilterList : " + e.getMessage());
		            return ResponseEntity.internalServerError().build();
		        }
		        return ResponseEntity.ok(dataList);
		    }
	
	 @RequestMapping(
		        value = "/add-left-menu",
		        method = RequestMethod.POST,
		        produces = MediaType.APPLICATION_JSON_VALUE
		    )
		    public ResponseEntity<Map<String, Object>> addLeftMenu(
		            HttpSession session,
		            @ModelAttribute TrainingType obj) {
		 
		        Map<String, Object> response = new HashMap<>();
		        try {
		            String userId = (String) session.getAttribute("USER_ID");
		            obj.setCreated_by_user_id_fk(userId);
		 
		            boolean flag = service.addLeftMenu(obj);
		            if (flag) {
		                response.put("success", true);
		                response.put("message", "Left Menu Added Successfully.");
		            } else {
		                response.put("success", false);
		                response.put("message", "Adding Left Menu failed. Try again.");
		            }
		        } catch (Exception e) {
		            e.printStackTrace();
		            logger.error("addLeftMenu : " + e.getMessage());
		            response.put("success", false);
		            response.put("message", "Adding Left Menu failed. Try again.");
		            return ResponseEntity.internalServerError().body(response);
		        }
		        return ResponseEntity.ok(response);
		    }
	 
	
	 @RequestMapping(
		        value = "/update-left-menu",
		        method = RequestMethod.POST,
		        produces = MediaType.APPLICATION_JSON_VALUE
		)
		public ResponseEntity<Map<String, Object>> updateLeftMenu(
		        HttpSession session,
		        @ModelAttribute TrainingType obj) {

		    Map<String, Object> response = new HashMap<>();

		    try {
		        System.out.println("========== CONTROLLER ==========");
		        System.out.println("Dashboard Id : " + obj.getDashboard_id());
		        System.out.println("Status       : " + obj.getStatus());

		        String userId = (String) session.getAttribute("USER_ID");
		        obj.setCreated_by_user_id_fk(userId);

		        boolean flag = service.updateLeftMenu(obj);

		        System.out.println("Service Returned : " + flag);

		        if (flag) {
		            response.put("success", true);
		            response.put("message", "Left Menu Updated Successfully.");
		        } else {
		            System.out.println("updateLeftMenu() returned FALSE");
		            response.put("success", false);
		            response.put("message", "Updating Left Menu failed.");
		        }

		    } catch (Exception e) {

		        System.out.println("========== CONTROLLER EXCEPTION ==========");
		        e.printStackTrace();

		        Throwable t = e;
		        while (t.getCause() != null) {
		            t = t.getCause();
		        }

		        System.out.println("Root Cause : " + t.getMessage());

		        response.put("success", false);
		        response.put("message", t.getMessage());

		        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
		    }

		    return ResponseEntity.ok(response);
		}
		 
	
	  @RequestMapping(
		        value = "/delete-left-menu",
		        method = RequestMethod.POST,
		        produces = MediaType.APPLICATION_JSON_VALUE
		    )
		    public ResponseEntity<Map<String, Object>> deleteLeftMenu(@ModelAttribute TrainingType obj) {
		        Map<String, Object> response = new HashMap<>();
		        try {
		            boolean flag = service.deleteLeftMenu(obj);
		            if (flag) {
		                response.put("success", true);
		                response.put("message", "Left Menu Deleted Successfully.");
		            } else {
		                response.put("success", false);
		                response.put("message", "Something went wrong. Try again.");
		            }
		        } catch (Exception e) {
		            e.printStackTrace();
		            logger.error("deleteLeftMenu : " + e.getMessage());
		            response.put("success", false);
		            response.put("message", "Something went wrong. Try again.");
		            return ResponseEntity.internalServerError().body(response);
		        }
		        return ResponseEntity.ok(response);
		    }
	  
	  
	  
	  @GetMapping("/ajax/getLeftMenuFilters")
	  public ResponseEntity<?> getLeftMenuFilters(HttpServletRequest request) {

	      String menuId = request.getParameter("dashboard_menu_id_fk");
	      String subMenuId = request.getParameter("dashboard_sub_menu_id_fk"); // NEW

	      try {
	          List<TrainingType> filters = service.getLeftMenuFilters(menuId, subMenuId);
	          System.out.println("menuId: " + menuId + ", subMenuId: " + subMenuId);
	          return ResponseEntity.ok(filters);
	      } catch (Exception e) {
	          return ResponseEntity.status(500).body("Error: " + e.getMessage());
	      }
	  }
	  
	  
	  // POST — save filters (receives JSON array)
	  @RequestMapping(value = "/ajax/saveLeftMenuFilters",
	      method = RequestMethod.POST,
	      consumes = MediaType.APPLICATION_JSON_VALUE,
	      produces = MediaType.APPLICATION_JSON_VALUE)
	  public ResponseEntity<Map<String, Object>> saveLeftMenuFilters(
	          @RequestBody List<TrainingType> filters, HttpSession session) {
	      Map<String, Object> response = new HashMap<>();
	      try {
	          String userId = (String) session.getAttribute("USER_ID");
	          boolean flag = service.saveLeftMenuFilters(filters, userId);
	          response.put("success", flag);
	          response.put("message", flag ? "Filters saved successfully." : "Save failed.");
	          return ResponseEntity.ok(response);
	      } catch (Exception e) {
	          logger.error("saveLeftMenuFilters: " + e.getMessage());
	          response.put("success", false);
	          response.put("message", e.getMessage());
	          return ResponseEntity.internalServerError().body(response);
	      }
	  }
}
