package com.er.erbackend.repo;

import java.util.List;

import com.er.erbackend.DTO.Safety;

public interface ISafetyRepo {

	List<Safety> getProjectsListForSafetyForm(Safety obj) throws Exception;

	List<Safety> getContractsListForSafetyForm(Safety obj) throws Exception;

}
