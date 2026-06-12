package com.swr.swrbackend.service;

import com.swr.swrbackend.DTO.ForgetApiResp;

public interface ForgotPasswordService {

	ForgetApiResp sendOtp(String email);

	ForgetApiResp verifyOtp(String email, String otp);

    ForgetApiResp updatePassword(String email, String newPassword, String confirmPassword);

}
