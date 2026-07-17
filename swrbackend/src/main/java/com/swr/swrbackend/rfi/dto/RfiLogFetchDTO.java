package com.swr.swrbackend.rfi.dto;

import java.util.List;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class RfiLogFetchDTO {

	private String userRole;
	private String userName;
	private String userId;
	private String userType;
	private String deparmentFK;
	private String project;
	private String work;
	private String contract;
	private String searchText;
	private List<String> contracts;

}
