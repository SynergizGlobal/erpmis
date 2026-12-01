package com.er.erbackend.service;

import java.util.List;

import com.er.erbackend.DTO.Issue;

public interface IIssuesDetailsReportService {
	
	public Issue getIssue(Issue obj) throws Exception;

	public List<Issue> getIssueHistory(Issue obj) throws Exception;


}
