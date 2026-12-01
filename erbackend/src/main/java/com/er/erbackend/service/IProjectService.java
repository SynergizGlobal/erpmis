package com.er.erbackend.service;

import java.util.List;

import com.er.erbackend.DTO.Contract;
import com.er.erbackend.DTO.Project;
import com.er.erbackend.DTO.Training;
import com.er.erbackend.DTO.UserProjectCount;
import com.er.erbackend.DTO.Year;
import com.er.erbackend.dms.dto.ProjectDTO;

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
