package com.swr.swrbackend.rfi.service;

import java.util.List;

import com.swr.swrbackend.rfi.constants.EnumValidation;
import com.swr.swrbackend.rfi.dto.GetRfiDTO;
import com.swr.swrbackend.rfi.dto.RfiDetailsDTO;
import com.swr.swrbackend.rfi.dto.RfiValidateDTO;

public interface RfiValidationService {

	List<GetRfiDTO> showValidations(String UserRole, String UserType, String UserId, String Department,
			String UserName, String desingation);

	boolean validateRfi(RfiValidateDTO dto);

	String sendRfiForValidation(Long rfiId, EnumValidation validationAuth);

	RfiDetailsDTO getRfiPreview(Long rfiId);
	
	List<String> getValidationProjectFilter(
	        String userRole,
	        String userType,
	        String userId,
	        String department,
	        String contract);

	List<String> getValidationContractFilter(
	        String userRole,
	        String userType,
	        String userId,
	        String department,
	        String project);
	
	
}
