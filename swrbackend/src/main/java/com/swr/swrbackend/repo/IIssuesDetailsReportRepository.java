package com.swr.swrbackend.repo;

import java.util.List;

import com.swr.swrbackend.DTO.Issue;


public interface IIssuesDetailsReportRepository {
	
	public Issue getIssue(Issue obj) throws Exception;

	public List<Issue> getIssueHistory(Issue obj) throws Exception;


}
