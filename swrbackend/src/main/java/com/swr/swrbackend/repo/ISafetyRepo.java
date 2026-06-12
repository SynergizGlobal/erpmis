package com.swr.swrbackend.repo;

import java.util.List;

import com.swr.swrbackend.DTO.Safety;

public interface ISafetyRepo {

	List<Safety> getProjectsListForSafetyForm(Safety obj) throws Exception;

	List<Safety> getContractsListForSafetyForm(Safety obj) throws Exception;

}
