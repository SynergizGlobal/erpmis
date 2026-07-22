package com.swr.swrbackend.repo;

import java.util.List;

import com.swr.swrbackend.DTO.Contract;
import com.swr.swrbackend.DTO.Project;
import com.swr.swrbackend.DTO.Training;
import com.swr.swrbackend.DTO.UserProjectCount;
import com.swr.swrbackend.DTO.Year;

public interface IProjectRepository {

	public List<Project> getProjectList(Project project)throws Exception;

	public Project getProject(String projectId, Project project)throws Exception;

	public boolean updateProject(Project project)throws Exception;

	public boolean addProject(Project project)throws Exception;

	public boolean deleteProject(String projectId, Project project)throws Exception;

	public List<Project> getFileNames(String projectId) throws Exception;

	public List<Year> getYearList() throws Exception;

	public List<Project> getProjectPinkBookList() throws Exception;

	public List<Project> getProjectFileTypes() throws Exception;

	public List<Project> getProjectTypeDetails() throws Exception;

	public List<Project> getRailwayZones() throws Exception;

	public List<Project> getAllDivisions() throws Exception;

	public List<Project> getAllSections() throws Exception;

	public String[] uploadProjectChainagesData(List<Project> projectChainagesList, Project project) throws Exception;
	public boolean saveProjectChainagesDataUploadFile(Project obj) throws Exception;

	 List<Project>findAll();

	 public List<String>  findByUserId(String userId);

	    public List<String> getProjectsForOtherUsersByUserId(String userId);

	    public	List<Project> getAllDivisionsForRailWayZone(String railwayZone) throws Exception;

		public List<Project> getProjectListByType(Project project) throws Exception;

		boolean isProjectNameDuplicate(String projectName, String excludeId) throws Exception;

		public List<Contract> getOrganizationChart()  throws Exception;
		
		public List<UserProjectCount> getUsersByType() throws Exception;

}
