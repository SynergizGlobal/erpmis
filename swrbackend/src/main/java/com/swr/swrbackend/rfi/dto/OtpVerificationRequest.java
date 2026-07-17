package com.swr.swrbackend.rfi.dto;

import lombok.Data;

@Data
public class OtpVerificationRequest {
	private String emailId;
	private String otp;

}
