package com.swr.swrbackend.service;

import java.util.List;

import com.swr.swrbackend.DTO.Structure;


public interface IStructureFormService {

	
	List<Structure> getStructuresList(Structure obj, int startIndex, int offset, String searchParameter) throws Exception;
	
	int getTotalRecords(Structure obj, String searchParameter) throws Exception;
	
	List<Structure> getWorkStatusListForFilter(Structure obj) throws Exception;
	
	List<Structure> getContractsListForFilter(Structure obj) throws Exception;
	
	List<Structure> getStructureTypeListForFilter(Structure obj) throws Exception;
	
	List<Structure> getStructureDetailsLocations(Structure obj) throws Exception;

	List<Structure> getStructureDetailsTypes(Structure obj) throws Exception;

	Structure getStructuresFormDetails(Structure obj) throws Exception;
	
	List<Structure> getTypeDetailsListForStructureForm(Structure obj) throws Exception;
	
	boolean updateStructureForm(Structure obj) throws Exception;


}
