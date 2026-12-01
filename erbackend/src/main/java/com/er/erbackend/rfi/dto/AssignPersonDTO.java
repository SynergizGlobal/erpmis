package com.er.erbackend.rfi.dto;

import lombok.Data;

@Data
public class AssignPersonDTO {
	
	private String rfi_Id;
	private String clientUserId;
	private String assignedPersonClient;
	private String clientDepartment;

}
