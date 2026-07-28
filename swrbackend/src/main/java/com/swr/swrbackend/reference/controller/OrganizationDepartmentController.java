package com.swr.swrbackend.reference.controller;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.apache.log4j.Logger;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.propertyeditors.StringTrimmerEditor;
import org.springframework.web.bind.WebDataBinder;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.InitBinder;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RestController;

import com.swr.swrbackend.reference.Iservice.OrganizationDepartmentService;
import com.swr.swrbackend.reference.model.TrainingType;

import jakarta.servlet.http.HttpSession;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
public class OrganizationDepartmentController {

	@InitBinder
	public void initBinder(WebDataBinder binder) {
		binder.registerCustomEditor(String.class, new StringTrimmerEditor(true));
	}

	Logger logger = Logger.getLogger(OrganizationDepartmentController.class);

	@Autowired
	OrganizationDepartmentService service;

	@GetMapping(value = "/organization-department")
	public Map<String, Object> organizationDepartment(HttpSession session,
	                                                    @ModelAttribute TrainingType obj) {

		Map<String, Object> response = new HashMap<>();

		try {

			// Approval Authority List
			TrainingType approvalObj = new TrainingType();
			approvalObj = service.getApprovalAuthorityList(approvalObj);

			// Department List
			TrainingType deptObj = new TrainingType();
			deptObj = service.getDepartmentList(deptObj);

			// Organization-Department Mapping List
			List<TrainingType> mappingList = service.getOrganizationDepartmentMappingList();

			response.put("approvalAuthority", approvalObj.getApprovalAuthorityList());
			response.put("departmentList", deptObj.getDepartmentList());
			response.put("mappingList", mappingList);

		} catch (Exception e) {
			logger.error("Error loading Organization Department page", e);
			response.put("error", "Unable to load Organization Department data.");
		}

		return response;
	}

	@PostMapping(value = "/save-organization-department")
	public String saveOrganizationDepartment(@ModelAttribute TrainingType obj) throws Exception {

		int count = service.checkOrganizationDepartmentExists(obj);

		if (count > 0) {
			return "DUPLICATE";
		}

		service.saveOrganizationDepartment(obj);

		return "SUCCESS";
	}

	@PutMapping(value = "/update-organization-department")
	public String updateOrganizationDepartmentMapping(@ModelAttribute TrainingType obj) {

		try {
			service.updateOrganizationDepartmentMapping(obj);
			return "SUCCESS";
		} catch (Exception e) {
			logger.error("Error updating Organization Department mapping", e);
			return "error";
		}
	}

	@DeleteMapping(value = "/delete-organization-department")
	public String deleteOrganizationDepartmentMapping(@ModelAttribute TrainingType obj) {

		try {
			service.deleteOrganizationDepartmentMapping(obj);
			return "SUCCESS";
		} catch (Exception e) {
			logger.error("Error deleting Organization Department mapping", e);
			return "error";
		}
	}
}
