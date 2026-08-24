package com.swr.swrbackend.rfi.service;

import java.util.List;

import com.swr.swrbackend.rfi.constants.EnumValidation;
import com.swr.swrbackend.rfi.dto.ContractFilterDto;
import com.swr.swrbackend.rfi.dto.GetRfiDTO;
import com.swr.swrbackend.rfi.dto.ProjectFilterDto;
import com.swr.swrbackend.rfi.dto.RfiCategoryFilterDto;
import com.swr.swrbackend.rfi.dto.RfiDetailsDTO;
import com.swr.swrbackend.rfi.dto.RfiValidateDTO;
import com.swr.swrbackend.rfi.dto.ValidationFilterRequestDto;

public interface RfiValidationService {

	List<GetRfiDTO> showValidations(
	        String userRole,
	        String userType,
	        String userId,
	        String department,
	        String userName,
	        String designation,
	        ValidationFilterRequestDto request);

	boolean validateRfi(RfiValidateDTO dto);

	String sendRfiForValidation(Long rfiId, EnumValidation validationAuth);

	RfiDetailsDTO getRfiPreview(Long rfiId);
	
	List<ProjectFilterDto> getValidationProjectFilter(
	        String userRole,
	        String userType,
	        String userId,
	        String department,
	        ValidationFilterRequestDto request);


	List<ContractFilterDto> getValidationContractFilter(
	        String userRole,
	        String userType,
	        String userId,
	        String department,
	        ValidationFilterRequestDto request);


	List<RfiCategoryFilterDto> getValidationRfiCategoryFilter(
	        String userRole,
	        String userType,
	        String userId,
	        String department,
	        ValidationFilterRequestDto request);
	
	
}
