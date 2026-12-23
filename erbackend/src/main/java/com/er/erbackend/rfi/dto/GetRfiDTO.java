package com.er.erbackend.rfi.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
@Getter
public class GetRfiDTO {
	
	public String rfiCategory;
	public String stringRfiId;
	public Long longRfiId;
	public Long longRfiValidateId;
	private String status;
	private String remarks;
	private String rfiStatus;
	private Boolean isRfiReOpened;
	private String comment;
	private String projectName;
	private String contractName;
	
	

}
