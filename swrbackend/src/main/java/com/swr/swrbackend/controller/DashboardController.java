package com.swr.swrbackend.controller;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.swr.swrbackend.DTO.Dashboard;
import com.swr.swrbackend.entity.User;
import com.swr.swrbackend.service.IDashboardService;

import jakarta.servlet.http.HttpSession;

@RestController
@RequestMapping("/dashboard")
public class DashboardController {
	@Autowired
	private IDashboardService dashboardService;
	
	/*@GetMapping("/api/getDashboardModules")
	List<Dashboard> getDashboardModules(HttpSession session) {
		User user = (User) session.getAttribute("user");
		return dashboardService.getDashboardsList("Module", user);
	}
	
	@GetMapping("/api/getDashboardProjects")
	List<Dashboard> getDashboardProjects(HttpSession session) {
		User user = (User) session.getAttribute("user");
		return dashboardService.getDashboardsList("Project", user);
	}*/
}
