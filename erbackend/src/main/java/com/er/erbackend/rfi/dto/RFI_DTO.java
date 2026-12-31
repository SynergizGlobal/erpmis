package com.er.erbackend.rfi.dto;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@JsonIgnoreProperties(ignoreUnknown = true)
public class RFI_DTO {

	private Long id;
	private String rfi_Id;
	private String contractId;
	private String structureType;
	private String action;

	// Payload sends "typeOfRfi" (lowercase 'fi'); Jackson's default getter-based
	// property naming would otherwise derive "typeOfRFI" from this field and
	// silently fail to bind -- explicit @JsonProperty removes the ambiguity.
	@JsonProperty("typeOfRfi")
	private String typeOfRFI;

	private String nameOfRepresentative;
	private String userIdOfRepresentative;

	private String contractorRepresentative;

	private List<String> enclosures;
	private String location;
	private String component;

	private String description;
	private String clientDepartment;
	private LocalDate dateOfSubmission, dateOfInspection, progressDate;
	private LocalTime TimeOfInspection;
	private String project;
	private String projectId;
	private String work;
	private String contract;
	private String structure;
	
	private String structureId;   
	
	private String structureName;
	
	private String item;
	//private List<String> materialIds;
	private String batchNo;


	private String element;
	private String activity;
	private String rfiDescription;

	private List<String> p6ActivityIdFk;
	private List<String> pmisCalcFk;
	private String status;
	private String contractor;
	private String dyHodUserId;
	private String measurementType;
	private String measurementValue;
	private String assignedPersonUserId;
	
	private String createdByUserName;
	private String createdByUserId;


	private String chainageFrom;
	private String chainageTo;
	private String layer;
	
	private Integer inspectionType;

	private String rfiRequired;

	private String boqItemRequired;
	private String boqItem;
	
	private String material;
	private List<Long> testIds;
	private List<String> selectedActivities;
	private List<String> selectedRfiDescriptions;
	private List<String> selectedEnclosures;
	private List<String> rfiDescriptions;

	private List<ActivityRowDTO> activities;

	@Data
	@NoArgsConstructor
	@AllArgsConstructor
	public static class ActivityRowDTO {

	    private String key;

	    private Integer id;

	    private Integer activityId;

	    private String activity;

	    private String activityName;
	    
	    private String component;
	    
	    private String element;
	    
	    private String description; 
	    
	    private String billItem;
	    
	    private Long boqItemId;

	    private String measurementType;
	    private String units;
	    private String length;
	    private String breadth;
	    private String height;
	    private String weight;
	    private String no;
	    private String totalQty;
	}
	
	private List<MaterialRowDTO> materials;

	@Data
	@NoArgsConstructor
	@AllArgsConstructor
	public static class MaterialRowDTO {
	    private String id;
	    private String materialCode;
		private String materialName;
	    private String quantity;
	    private String unit;
	}
}