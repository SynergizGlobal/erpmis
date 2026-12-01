package com.er.erbackend.service;

import java.util.List;

import com.er.erbackend.DTO.Safety;

public interface ISafetyService {

	List<Safety> getProjectsListForSafetyForm(Safety obj) throws Exception;

	List<Safety> getContractsListForSafetyForm(Safety obj) throws Exception;

}
