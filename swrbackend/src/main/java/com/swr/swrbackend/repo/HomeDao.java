package com.swr.swrbackend.repo;

import java.util.List;

public interface HomeDao {
	
	public List<String> getExecutionStatusList() throws Exception;
}