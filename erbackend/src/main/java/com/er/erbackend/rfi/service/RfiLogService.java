package com.er.erbackend.rfi.service;

import java.io.File;
import java.io.FileNotFoundException;
import java.util.List;

import com.er.erbackend.rfi.dto.ComponentFilterDto;
import com.er.erbackend.rfi.dto.ContractFilterDto;
import com.er.erbackend.rfi.dto.ElementFilterDto;
import com.er.erbackend.rfi.dto.ItemFilterDto;
import com.er.erbackend.rfi.dto.MaterialFilterDto;
import com.er.erbackend.rfi.dto.ProjectFilterDto;
import com.er.erbackend.rfi.dto.QualitySafetyFilterDto;
import com.er.erbackend.rfi.dto.RfiCategoryFilterDto;
import com.er.erbackend.rfi.dto.RfiLogDTO;
import com.er.erbackend.rfi.dto.RfiLogFetchDTO;
import com.er.erbackend.rfi.dto.RfiLogFilterRequestDto;
import com.er.erbackend.rfi.dto.RfiLogWrappedDTO;
import com.er.erbackend.rfi.dto.StructureFilterDto;
import com.er.erbackend.rfi.dto.StructureTypeFilterDto;

public interface RfiLogService {
	

	
	public  RfiLogWrappedDTO getRfiDetails(Long rfiId);

	public File getSignedPdfByTxnId(String txnId) throws FileNotFoundException;
	
	
	// ============================================================
	// RFI LOG FILTER METHODS
	// ============================================================
	
	
	
	List<RfiLogDTO> listFilteredRfiLog(
	        RfiLogFilterRequestDto request);

	List<RfiCategoryFilterDto> getRfiCategoryFilter(
	        RfiLogFilterRequestDto request);


	List<ProjectFilterDto> getProjectsFilter(
	        RfiLogFilterRequestDto request);


	List<ContractFilterDto> getContractsFilter(
	        RfiLogFilterRequestDto request);


	List<StructureTypeFilterDto> getStructureTypesFilter(
	        RfiLogFilterRequestDto request);


	List<StructureFilterDto> getStructuresFilter(
	        RfiLogFilterRequestDto request);
	

	List<ItemFilterDto> getItemsFilter(
	        RfiLogFilterRequestDto request);


	List<MaterialFilterDto> getMaterialsFilter(
	        RfiLogFilterRequestDto request);


	List<QualitySafetyFilterDto> getQualitySafetyFilter(
	        RfiLogFilterRequestDto request);

	
	List<ComponentFilterDto> getComponentsFilter(
	        RfiLogFilterRequestDto request);


	List<ElementFilterDto> getElementsFilter(
	        RfiLogFilterRequestDto request);
	


}
