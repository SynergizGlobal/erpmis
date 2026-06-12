package com.swr.swrbackend.service;

import java.util.List;

import com.swr.swrbackend.DTO.Issue;

public interface IIssuesDetailsReportService {
	
	public Issue getIssue(Issue obj) throws Exception;

	public List<Issue> getIssueHistory(Issue obj) throws Exception;


}
