package com.er.erbackend.rfi.service;

import java.util.List;
import java.util.Map;

import org.springframework.core.io.Resource;
import org.springframework.http.ResponseEntity;
import org.springframework.web.multipart.MultipartFile;

import com.er.erbackend.rfi.dto.ContractFilterDto;
import com.er.erbackend.rfi.dto.GetRfiDTO;
import com.er.erbackend.rfi.dto.ProjectFilterDto;
import com.er.erbackend.rfi.dto.RfiCategoryFilterDto;
import com.er.erbackend.rfi.dto.RfiDetailsDTO;
import com.er.erbackend.rfi.dto.RfiInspectionDetailDTO;
import com.er.erbackend.rfi.dto.RfiValidateDTO;
import com.er.erbackend.rfi.dto.RfiValidatorDTO;
import com.er.erbackend.rfi.dto.ValidationAccessResponseDto;
import com.er.erbackend.rfi.dto.ValidationFilterRequestDto;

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
		
		public RfiDetailsDTO getRfiPreview(Long rfiId, Long validationId);

		public RfiInspectionDetailDTO getRfiInspectionDetails(Long rfiId);
		
		String uploadSiteImages(
		        Long validationId,
		        Long rfiId,
		        List<MultipartFile> files,
		        String uploadedBy
		);

		String uploadValidationFiles(
		        Long validationId,
		        Long rfiId,
		        List<MultipartFile> files,
		        String description,
		        String uploadedBy
		);
		
		String deleteValidationSiteImage(Long id);

		String deleteValidationFile(Long id);
		
		
		Map<String, Object> getValidationDetails(Long validationId);
		
		ResponseEntity<Resource> viewValidationSiteImage(Long id);

		ResponseEntity<Resource> viewValidationFile(Long id);
	
}
