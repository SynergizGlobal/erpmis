package com.er.erbackend.DTO;

import com.fasterxml.jackson.annotation.JsonGetter;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonSetter;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Setter
@JsonIgnoreProperties(ignoreUnknown = true)
public class GovernmentLand {

	  private String id;
	    private String laIdFk;
	    private String district;
	    private String taluka;
	    private String village;
	    private String collector;
	    private String agency;
	    private String areaRequired; // DAO uses setDouble
	    private String chainageFrom;
	    private String chainageTo;
	   // private String surveyNo; // DAO calls getSurveyNo()
	    private String proposalSubmission;
	    private String letterOfPayment;
	    private Double amountDemanded; // DAO uses setDouble
	    private String noc;
	    private String valuationDate;
	    private Double payment; // DAO uses setDouble
	    private String paymentDate;
	    private String landTransfer;
	    
	    
	    private String section;
	    private Float sectionLengthKm;
	    private String sectionTdc; // Using String for DATE, or LocalDate if using Java 8+
	    private String stationStart;
	    private String stationEnd;
	    private String state;
	    private String subDivision; 
		private Float lengthRequiredKm;
	    private Float areaAcquired;
	    private Float lengthAcquired;
	    private String notificationUnder20B;
	    private String notificationUnder20C;
	    private String notificationUnder20D;
	    private String notificationUnder20H;
	    private String finalHandover;
	    private String calaName;
	    private String calaDesignation;
	    private String calaAppointmentDate;
	    private String proposalSubmissionLength;
	    private String proposalSubmissionArea;
	    
	    private String landPlanFileKey, jmSheetFileKey;
	    private String landPlanFileName, jmSheetFileName;
	    
	    private String surveyNo; // DAO calls getSurveyNo()
	    
	    @JsonGetter("surveyNumbers")
	    public String getSurveyNumbers() {
	        return surveyNo;
	    }

	    @JsonSetter("surveyNumbers")
	    public void setSurveyNumbers(String surveyNo) {
	        this.surveyNo = surveyNo;
	    }

}
