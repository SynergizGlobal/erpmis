	package com.swr.swrbackend.rfi.dto;
	
	import lombok.AllArgsConstructor;
	import lombok.Data;
	import lombok.NoArgsConstructor;
	
	@Data
	@AllArgsConstructor
	@NoArgsConstructor
	public class RfiDescriptionResponseDto {
	
	    private Integer id;
	    private String activity;
	    private Integer material;
	    private String rfiDescription;
	    private String enclosureIds;
	    private String enclosures;
	    private String rfiCategory;
	    private Boolean canDelete;
	}