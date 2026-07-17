package com.swr.swrbackend.rfi.dto;

import lombok.Data;

@Data
public class AssignPersonDTO {
	
	private String rfi_Id;
	private String clientUserId;
	private String assignedPersonClient;
	private String clientDepartment;

}
