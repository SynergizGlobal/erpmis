package com.swr.swrbackend.rfi.dto;

import java.util.List;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class RfiDescriptionDTO {
	
	 private int id;

	private String rfiDescription;
	private String pmisCalc;
    private List<String> enclosures;
	
	

}
