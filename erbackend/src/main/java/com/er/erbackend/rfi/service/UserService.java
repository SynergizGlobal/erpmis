package com.er.erbackend.rfi.service;

import java.util.List;
import java.util.Optional;

import com.er.erbackend.entity.User;
import com.er.erbackend.rfi.dto.UserProfileDTO;
import com.er.erbackend.rfi.dto.UserUpdateDTO;

public interface UserService {
	 
	 UserProfileDTO getUserProfile(String userId);
	 
     boolean updateContactDetails(String userId, UserUpdateDTO dto);

     boolean checkUserDSC(String userId);

	 byte[] getUserDSCImage(String userId);

	 boolean saveUserSignature(String userId, String eSignResponse, String signerName);
	 
	 public Optional<User> findById(String userId);

}
