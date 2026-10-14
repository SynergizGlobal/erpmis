package com.swr.swrbackend.rfi.service;

import java.util.List;
import java.util.Optional;

import com.swr.swrbackend.entity.User;
import com.swr.swrbackend.rfi.dto.UserProfileDTO;
import com.swr.swrbackend.rfi.dto.UserUpdateDTO;

public interface UserService {
	 
	 UserProfileDTO getUserProfile(String userId);
	 
     boolean updateContactDetails(String userId, UserUpdateDTO dto);

     boolean checkUserDSC(String userId);

	 byte[] getUserDSCImage(String userId);

	 boolean saveUserSignature(String userId, String eSignResponse, String signerName);
	 
	 public Optional<User> findById(String userId);

	 List<User> getWorkInspectionRepresentatives();

	 List<User> getMaterialInspectionRepresentatives();

	 List<User> getQualityOrSafetyInspectionRepresentatives();

}
