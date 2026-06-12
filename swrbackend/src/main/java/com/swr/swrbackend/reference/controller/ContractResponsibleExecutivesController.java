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
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.WebDataBinder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.InitBinder;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestMethod;
import org.springframework.web.bind.annotation.ResponseBody;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.ModelAndView;
import org.springframework.web.servlet.mvc.support.RedirectAttributes;

import com.swr.swrbackend.entity.User;
import com.swr.swrbackend.reference.Iservice.ContractResponsibleExecutivesService;
import com.swr.swrbackend.reference.Iservice.RrResponsibleExecutivesService;
import com.swr.swrbackend.reference.model.TrainingType;
import com.swr.swrbackend.service.UserService;

import jakarta.servlet.http.HttpSession;

@RestController
public class ContractResponsibleExecutivesController {
	@InitBinder
    public void initBinder(WebDataBinder binder) {
        binder.registerCustomEditor(String.class, new StringTrimmerEditor(true));
    }
	
	Logger logger = Logger.getLogger(ContractResponsibleExecutivesController.class);
	@Autowired
	RrResponsibleExecutivesService service;
	
	
	@Autowired
	ContractResponsibleExecutivesService mainService;
	
	@Autowired
	UserService userService;
	
//	@RequestMapping(value="/contract-executives",method={RequestMethod.GET,RequestMethod.POST})
//	public ModelAndView executives(HttpSession session,@ModelAttribute TrainingType obj){
//		ModelAndView model = new ModelAndView(PageConstants.contractExecutives);
//		try {
//			
//			List<TrainingType> executivesDetails = mainService.getExecutivesDetails(obj);
//			model.addObject("executivesDetails",executivesDetails);
//			
//			List<TrainingType> workDetails = mainService.getWorkDetails(obj);
//			model.addObject("workDetails",workDetails);
//			
//			List<TrainingType> usersDetails = mainService.getUsersDetails(obj);
//			model.addObject("usersDetails",usersDetails);
//		}catch (Exception e) {
//			e.printStackTrace();
//			logger.error("executives : " + e.getMessage());
//		}
//		return model;
//	}
	
	
	@GetMapping("/contract-executives")
	public ResponseEntity<Map<String, Object>> getContractExecutives(
	        HttpSession session) {

	    Map<String, Object> response = new HashMap<>();

	    try {
	        TrainingType obj = new TrainingType(); // prevent NPE in DAO

	        List<TrainingType> executivesDetails =
	                mainService.getExecutivesDetails(obj);

	        List<TrainingType> workDetails =
	                mainService.getWorkDetails(obj);

	        List<TrainingType> usersDetails =
	                mainService.getUsersDetails(obj);

	        response.put("success", true);
	        response.put("executivesDetails", executivesDetails);
	        response.put("projectDetails", workDetails);
	        response.put("usersDetails", usersDetails);

	        return ResponseEntity.ok(response);

	    } catch (Exception e) {
	        logger.error("getContractExecutives : " + e.getMessage(), e);
	        response.put("success", false);
	        response.put("message", "Failed to fetch Contract Executives data");
	        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
	    }
	}

	
	@RequestMapping(value = "/ajax/getProjectWiseContractResponsibleUsers", method = {RequestMethod.GET,RequestMethod.POST},produces=MediaType.APPLICATION_JSON_VALUE)
	@ResponseBody
	public List<TrainingType> getProjectWiseContractResponsibleUsers(@ModelAttribute TrainingType obj,HttpSession session) {
		List<TrainingType> contractorsFilterList = null;  
		try {
			User uObj = (User) session.getAttribute("user");
			String userRoleNameFk = uObj.getUserRoleNameFk();
			obj.setUser_role_code(userService.getRoleCode(userRoleNameFk));
			obj.setUser_id(uObj.getUserId());
			contractorsFilterList = mainService.getUsersDetails(obj);
		}catch (Exception e) {
			e.printStackTrace();
			logger.error("getContractorsFilterList : " + e.getMessage());
		}
		return contractorsFilterList;
	}	

	
	@RequestMapping(value = "/add-contract-executives", method = {RequestMethod.POST})
	@ResponseBody
	public ModelAndView addContractExecutives(@ModelAttribute TrainingType obj,RedirectAttributes attributes){
		ModelAndView model = new ModelAndView();
		try{
			model.setViewName("redirect:/contract-executives");
			boolean flag =  mainService.addContractExecutives(obj);
			if(flag) {
				attributes.addFlashAttribute("success", "Executives Added Succesfully.");
			}
			else {
				attributes.addFlashAttribute("error","Adding Executives is failed. Try again.");
			}
		}catch (Exception e) {
			attributes.addFlashAttribute("error","Adding Executives is failed. Try again.");
			logger.error("addContractExecutives : " + e.getMessage());
		}
		return model;
	}
	@RequestMapping(value = "/update-contract-executives", method = {RequestMethod.POST})
	@ResponseBody
	public ModelAndView updateContractExecutives(@ModelAttribute TrainingType obj,RedirectAttributes attributes){
		ModelAndView model = new ModelAndView();
		try{
			model.setViewName("redirect:/contract-executives");
			boolean flag =  mainService.updateContractExecutives(obj);
			if(flag) {
				attributes.addFlashAttribute("success", "Executives Updated Succesfully.");
			}
			else {
				attributes.addFlashAttribute("error","Updating Executives is failed. Try again.");
			}
		}catch (Exception e) {
			attributes.addFlashAttribute("error","Updating Executives is failed. Try again.");
			logger.error("updateContractExecutives : " + e.getMessage());
		}
		return model;
	}
}
