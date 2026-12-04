package com.er.erbackend.service;

import com.er.erbackend.DTO.ForgetApiResp;

public interface ForgotPasswordService {

	ForgetApiResp sendOtp(String email);

	ForgetApiResp verifyOtp(String email, String otp);

	ForgetApiResp updatePassword(String email, String newPassword, String confirmPassword);

	ForgetApiResp changePassword(String email, String oldPassword,
	                             String newPassword, String confirmPassword);
}