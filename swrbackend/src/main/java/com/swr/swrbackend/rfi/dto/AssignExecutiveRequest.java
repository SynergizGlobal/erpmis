package com.swr.swrbackend.rfi.dto;
import java.util.List; 


import lombok.Data;

@Data
public class AssignExecutiveRequest {
	private List<String>  contract;
	private List<String> contractId;
	private List<String> structureType;
	private List<String> structure;
	private List<String> structureId;
    private List<String> assignedPersonClient; 
    private String department;
    private String userId;
}
