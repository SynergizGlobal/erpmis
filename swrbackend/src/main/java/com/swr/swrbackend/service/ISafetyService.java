package com.swr.swrbackend.service;

import java.util.List;

import com.swr.swrbackend.DTO.Safety;

public interface ISafetyService {

	List<Safety> getProjectsListForSafetyForm(Safety obj) throws Exception;

	List<Safety> getContractsListForSafetyForm(Safety obj) throws Exception;

}
