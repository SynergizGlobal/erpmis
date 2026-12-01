package com.er.erbackend.repo;

import java.util.List;

public interface HomeDao {
	
	public List<String> getExecutionStatusList() throws Exception;
}