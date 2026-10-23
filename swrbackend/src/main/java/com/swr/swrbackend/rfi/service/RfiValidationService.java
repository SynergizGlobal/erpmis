package com.swr.swrbackend.rfi.service;

import java.util.List;

import com.swr.swrbackend.rfi.dto.ContractFilterDto;
import com.swr.swrbackend.rfi.dto.GetRfiDTO;
import com.swr.swrbackend.rfi.dto.ProjectFilterDto;
import com.swr.swrbackend.rfi.dto.RfiCategoryFilterDto;
import com.swr.swrbackend.rfi.dto.RfiDetailsDTO;
import com.swr.swrbackend.rfi.dto.RfiValidateDTO;
import com.swr.swrbackend.rfi.dto.RfiValidatorDTO;
import com.swr.swrbackend.rfi.dto.ValidationAccessResponseDto;
import com.swr.swrbackend.rfi.dto.ValidationFilterRequestDto;

public interface RfiValidationService {
	
	
	public ValidationAccessResponseDto getValidationAccess(
	        String userRole,
	        String userType,
	        String userId);

	List<GetRfiDTO> showValidations(
	        String userRole,
	        String userType,
	        String userId,
	        String department,
	        String userName,
	        String designation,
	        ValidationFilterRequestDto request);

	boolean validateRfi(RfiValidateDTO dto);


	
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
	

		List<RfiValidatorDTO> getValidatorsList(
		        String contractId,
		        String rfiCategory,
		        Long rfiId);
	
		String sendRfiForValidation(
		        Long rfiId,
		        String sentToUserId,
		        String sentToUserName,
		        String validationType,
		        String senderUserId,
		        String senderUserName
		);
		
		public RfiDetailsDTO getRfiPreview(Long rfiId);
	
}
