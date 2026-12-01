package com.er.erbackend.repo;

import java.util.List;

import com.er.erbackend.DTO.Issue;


public interface IIssuesDetailsReportRepository {
	
	public Issue getIssue(Issue obj) throws Exception;

	public List<Issue> getIssueHistory(Issue obj) throws Exception;


}
