package com.swr.swrbackend.reference.controller;

import org.apache.log4j.Logger;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.propertyeditors.StringTrimmerEditor;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.WebDataBinder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.InitBinder;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RestController;

import com.swr.swrbackend.reference.Iservice.ApprovalMatrixService;
import com.swr.swrbackend.reference.model.TrainingType;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
public class ApprovalMatrixController {

	@InitBinder
	public void initBinder(WebDataBinder binder) {
		binder.registerCustomEditor(String.class, new StringTrimmerEditor(true));
	}

	Logger logger = Logger.getLogger(ApprovalMatrixController.class);

	@Autowired
	ApprovalMatrixService service;

	/**
	 * REST equivalent of the old ModelAndView-based approvalMatrix() method.
	 * Returns the same two objects (approvalMatrixDetails, drawingTypeDetails)
	 * that were previously added to the ModelAndView, now as a JSON body:
	 *
	 * {
	 *   "approvalMatrixDetails": { "dList1": [...approval authorities...], "countList": [...existing matrix rows...] },
	 *   "drawingTypeDetails": { "dList1": [...drawing types...] }
	 * }
	 */
	@GetMapping(value = "/approval-matrix")
	public Map<String, Object> approvalMatrix(@ModelAttribute TrainingType obj) {

	    Map<String, Object> response = new HashMap<>();

	    try {
	        TrainingType approvalMatrixDetails = service.getApprovalMatrixDetails(new TrainingType());
	        TrainingType drawingTypeDetails = service.getDrawingTypeDetails(new TrainingType());
	        List<String> lockedAuthorities = service.getLockedApprovalAuthorities();

	        response.put("approvalMatrixDetails", approvalMatrixDetails);
	        response.put("drawingTypeDetails", drawingTypeDetails);
	        response.put("lockedAuthorities", lockedAuthorities);

	    } catch (Exception e) {
	        e.printStackTrace();
	        logger.error("approvalMatrix : " + e.getMessage());
	    }

	    return response;
	}

	@PostMapping(value = "/updateApprovalMatrixStatus")
	public String updateApprovalMatrixStatus(TrainingType obj) {
	    try {
	        service.updateApprovalMatrixStatus(obj);
	        return "success";
	    } catch (Exception e) {
	        e.printStackTrace();
	        String detail = (e.getCause() != null) ? e.getCause().getMessage() : e.getMessage();
	        return "ERROR: " + detail;
	    }
	}

	@PostMapping(value = "/insertApprovalMatrix")
	public int insertApprovalMatrix(TrainingType obj) throws Exception {
		return service.insertApprovalMatrix(obj);
	}
}