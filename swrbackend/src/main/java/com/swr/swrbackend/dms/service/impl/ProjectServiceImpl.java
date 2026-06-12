package com.swr.swrbackend.dms.service.impl;

import java.util.ArrayList;

import java.util.List;

import org.springframework.stereotype.Service;

import com.swr.swrbackend.DTO.Project;
import com.swr.swrbackend.dms.common.CommonUtil;
import com.swr.swrbackend.dms.dto.ProjectDTO;
import com.swr.swrbackend.dms.service.ProjectService;
import com.swr.swrbackend.entity.User;
import com.swr.swrbackend.repo.ProjectRepository;
import com.swr.swrbackend.repo.UserDao;


import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class ProjectServiceImpl implements ProjectService {

	private final ProjectRepository projectRepository;
	private final UserDao userRepository;
	
	@Override
	public List<ProjectDTO> getAllProjects() {
		// TODO Auto-generated method stub
		List<ProjectDTO> projectDTOs = new ArrayList<>();
		for (Project project : projectRepository.findAll()) {
			projectDTOs.add(ProjectDTO.builder()
					.id(project.getProject_name())
					.name(project.getProject_name())	
					.build());
		}
		return projectDTOs;
	}

	@Override
	public List<ProjectDTO> getProjectsByUserId(String userId) {
		List<ProjectDTO> projectDTOs = new ArrayList<>();
		for (String projectName : projectRepository.findByUserId(userId)) {
			projectDTOs.add(ProjectDTO.builder()
					.id(projectName)
					.name(projectName)		
					.build());
		}
		return projectDTOs;
	}

	@Override
	public List<ProjectDTO> getProjects(String userId, String userRoleNameFk) {
		User user = userRepository.findById(userId).get();
    	if(CommonUtil.isITAdminOrSuperUser(user)) {
    		//IT Admin
    		return this.getAllProjects();
    	} else if(userRoleNameFk.equals("Contractor")) {
    		return this.getProjectsByUserId(userId);
    	} else {
    		return this.getProjectsForOtherUsersByUserId(userId);
    	}
	}

	private List<ProjectDTO> getProjectsForOtherUsersByUserId(String userId) {
		List<ProjectDTO> projectDTOs = new ArrayList<>();
		for (String projectName : projectRepository.getProjectsForOtherUsersByUserId(userId)) {
			projectDTOs.add(ProjectDTO.builder()
					.id(projectName)
					.name(projectName)		
					.build());
		}
		return projectDTOs;
	}

}
