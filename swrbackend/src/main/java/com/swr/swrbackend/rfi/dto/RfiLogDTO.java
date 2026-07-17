package com.swr.swrbackend.rfi.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class RfiLogDTO {
	private long id;
    private String rfiId;
    private String structure;
    private String rfiDescription;
    private String rfiRequestedBy;
    private String department;
    private String person;
    private String dateRaised;
    private String conRespondedDate;
    private String enggRespondedDate;
    private String enggApproval;
    private String status;
    private String eStatus;
    private String notes;
    private String validationStatus;
    private String project;
    private String work;
    private String contract;
	private String nameOfRepresentative;
	private String txnId;


}