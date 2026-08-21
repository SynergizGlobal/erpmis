package com.swr.swrbackend.rfi.service;

import java.io.File;
import java.io.FileNotFoundException;
import java.util.List;

import com.swr.swrbackend.rfi.dto.ContractFilterDto;
import com.swr.swrbackend.rfi.dto.ItemFilterDto;
import com.swr.swrbackend.rfi.dto.MaterialFilterDto;
import com.swr.swrbackend.rfi.dto.ProjectFilterDto;
import com.swr.swrbackend.rfi.dto.QualitySafetyFilterDto;
import com.swr.swrbackend.rfi.dto.RfiCategoryFilterDto;
import com.swr.swrbackend.rfi.dto.RfiLogDTO;
import com.swr.swrbackend.rfi.dto.RfiLogFetchDTO;
import com.swr.swrbackend.rfi.dto.RfiLogFilterRequestDto;
import com.swr.swrbackend.rfi.dto.RfiLogWrappedDTO;
import com.swr.swrbackend.rfi.dto.StructureFilterDto;
import com.swr.swrbackend.rfi.dto.StructureTypeFilterDto;

public interface RfiLogService {
	
	
	List<RfiLogDTO> listFilteredRfiLog(
	        RfiLogFilterRequestDto request);
	
	public  RfiLogWrappedDTO getRfiDetails(Long rfiId);

	public File getSignedPdfByTxnId(String txnId) throws FileNotFoundException;
	
	
	// ============================================================
	// RFI LOG FILTER METHODS
	// ============================================================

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

	


}
