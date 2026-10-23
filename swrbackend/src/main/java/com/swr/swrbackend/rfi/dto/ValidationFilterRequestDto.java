package com.swr.swrbackend.rfi.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class ValidationFilterRequestDto {
	
	private Long rfiId;

    private String projectId;

    private String contractId;

    private String rfiCategory;
}