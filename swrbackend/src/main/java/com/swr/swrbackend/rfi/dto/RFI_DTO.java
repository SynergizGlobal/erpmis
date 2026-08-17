package com.swr.swrbackend.rfi.dto;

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

	// Frontend sends "contractorRepresentative" directly (a user id string).
	private String contractorRepresentative;

	private List<String> enclosures;
	private String location;
	private String component;

	private String description;
	private String clientDepartment;
	private LocalDate dateOfSubmission, dateOfInspection;
	private LocalTime TimeOfInspection;
	private String project;
	private String projectId;
	private String work;
	private String contract;
	private String structure;
	
	private String structureId;   // <-- add this line


	// Both changed from List<String> to String -- frontend sends single
	// values here, not arrays (this was the actual bug: 'idx-1' and
	// 'Km 130.00 to Km 130.25' are plain strings, not JSON arrays).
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

	// ---- Added for the current WorkRFI.jsx form ----

	private String chainageFrom;
	private String chainageTo;
	private String layer;

	private String rfiRequired;

	private String boqItemRequired;
	private String boqItem;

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
		private String id;
		private String activity;
		private String unit;
		private String scope;
		private String completed;
		private String inspectionQty;
	}
	
	private List<MaterialRowDTO> materials;

	@Data
	@NoArgsConstructor
	@AllArgsConstructor
	public static class MaterialRowDTO {
	    private String id;
	    private String materialName;
	    private String quantity;
	    private String unit;
	}
}