package com.er.erbackend.DTO;

import lombok.Data;

@Data
public class NewPasswordRequest {
	private String newPassword;
	private String confirmPassword;
	private String emailId;

}
