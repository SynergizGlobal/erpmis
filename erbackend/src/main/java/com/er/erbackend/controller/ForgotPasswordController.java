package com.er.erbackend.controller;

import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import com.er.erbackend.DTO.ChangePasswordRequest;

import com.er.erbackend.DTO.ForgotPasswordRequest;
import com.er.erbackend.DTO.NewPasswordRequest;
import com.er.erbackend.DTO.OtpVerificationRequest;
import com.er.erbackend.DTO.ForgetApiResp;
import com.er.erbackend.service.ForgotPasswordService;

@RestController
@RequestMapping("/api/forgot")
public class ForgotPasswordController {
	
	 @Autowired
	    private ForgotPasswordService forgotPasswordService;

	 @PostMapping("/send-otp")
	 public ResponseEntity<ForgetApiResp> sendOtp(@RequestBody ForgotPasswordRequest request) {
		 ForgetApiResp response = forgotPasswordService.sendOtp(request.getEmailId());

	     if (!response.isSuccess()) {
	         return ResponseEntity.badRequest().body(response);
	     }

	     return ResponseEntity.ok(response);
	 }

	 @PostMapping("/verify-otp")
	 public ResponseEntity<ForgetApiResp> verifyOtp(@RequestBody OtpVerificationRequest request) {

	     ForgetApiResp response = forgotPasswordService.verifyOtp(
	             request.getEmailId(),
	             request.getOtp()
	     );

	     if (!response.isSuccess()) {
	         return ResponseEntity.badRequest().body(response);
	     }

	     return ResponseEntity.ok(response);
	 }

	    @PostMapping("/reset-password")
	    public ResponseEntity<ForgetApiResp> resetPassword(@RequestBody NewPasswordRequest request) {

	        ForgetApiResp response = forgotPasswordService.updatePassword(
	                request.getEmailId(),
	                request.getNewPassword(),
	                request.getConfirmPassword()
	        );

	        if (!response.isSuccess()) {
	            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(response);
	        }

	        return ResponseEntity.ok(response);
	    }
	    
	    @PostMapping("/change-password")
	    public ResponseEntity<ForgetApiResp> changePassword(@RequestBody ChangePasswordRequest request) {

	        ForgetApiResp response = forgotPasswordService.changePassword(
	                request.getEmailId(),
	                request.getOldPassword(),
	                request.getNewPassword(),
	                request.getConfirmPassword()
	        );

	        if (!response.isSuccess()) {
	            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(response);
	        }

	        return ResponseEntity.ok(response);
	    }


}
