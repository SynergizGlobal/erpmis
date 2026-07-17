package com.swr.swrbackend.rfi.dto;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class RFI_DTO {

	private Long id;
	private String rfi_Id;
	private String contractId;
	private String structureType;
	private String action;
	private String typeOfRFI;
	private String nameOfRepresentative;
	private String userIdOfRepresentative;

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
	private List<String> element;
	private List<String> activity;
	private List<String> p6ActivityIdFk;
	private List<String> rfiDescription;
	private List<String> pmisCalcFk;
	private String status;
	private String contractor;
	private String dyHodUserId;
	private String measurementType;
	private String measurementValue;
	private String assignedPersonUserId;




}
