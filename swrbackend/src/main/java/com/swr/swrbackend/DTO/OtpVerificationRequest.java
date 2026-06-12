package com.swr.swrbackend.DTO;

import lombok.Data;

@Data
public class OtpVerificationRequest {
	private String emailId;
	private String otp;

}
