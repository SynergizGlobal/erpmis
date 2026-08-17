package com.swr.swrbackend.rfi.dto;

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
	private String valdationAuth;
	private String comment;
	private String projectName;
	private String contractName;
	

}
