package com.swr.swrbackend.service;

import java.util.List;

import com.swr.swrbackend.DTO.Contract;
import com.swr.swrbackend.DTO.Project;
import com.swr.swrbackend.DTO.Training;
import com.swr.swrbackend.DTO.UserProjectCount;
import com.swr.swrbackend.DTO.Year;
import com.swr.swrbackend.dms.dto.ProjectDTO;

public interface IProjectService {

	public List<Project> getProjectList(Project project)throws Exception;
	public List<Project> getProjectListByType(Project project)throws Exception;
	
	

	public Project getProject(String projectId, Project project)throws Exception;

	public boolean updateProject(Project project)throws Exception;

	public boolean addProject(Project project)throws Exception;

	public boolean deleteProject(String projectId, Project project)throws Exception;

	public List<Project> getFileNames(String projectId) throws Exception;

	public List<Year> getYearList() throws Exception;

	public List<Project> getProjectPinkBookList() throws Exception;

	public List<Project> getProjectFileTypes() throws Exception;
	
	public List<Project> getAllDivisionsForRailWayZone(String railwayZone) throws Exception ;

	public List<Project> getProjectTypeDetails() throws Exception;

	public List<Project> getRailwayZones() throws Exception;

	public List<Project> getAllDivisions() throws Exception;

	public List<Project> getAllSections() throws Exception;

	public String[] uploadProjectChainagesData(List<Project> projectChainagesList, Project project) throws Exception;
	public boolean saveProjectChainagesDataUploadFile(Project obj) throws Exception;
	
	public List<ProjectDTO> getProjects(String userId, String userRoleNameFk);
	public List<Contract> getOrganizationChart() throws Exception;
	boolean isProjectNameDuplicate(String project_name, String excludeId) throws Exception;
	public List<UserProjectCount> getUsersByType() throws Exception;

}
