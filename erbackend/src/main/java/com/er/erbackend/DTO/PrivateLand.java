package com.er.erbackend.DTO;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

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
public class PrivateLand {
	
    private String id;
    private String laIdFk;
    private String district;
    private String taluka;
    private String village;
    private String collector;
    private String areaRequired; // DAO uses setDouble
    private String chainageFrom;
    private String chainageTo;
    private String surveyNumbers; // DAO expects getSurveyNumbers()
    private String submissionOfProposal;
    private String notificationUnder20A;
    private String notificationUnder20E;
    private String jmMeasurement;
    private String acquisitionUnder20F;
    private String grievanceSurveyNos;
    
    private String section;
    private Float sectionLengthKm;
    private String sectionTdc; 
    private String stationStart;
    private String stationEnd;
    private String state;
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
    private String subDivision;
    private String proposalSubmissionLength;
    private String proposalSubmissionArea;
    
 // ── STAGE FIELDS (flat columns in private_land table) ──────────

 // 20A
 private String issuance20a;
 private String status20a;
 private String remarks20a;

 // 20B
 private String issuance20b;
 private String status20b;
 private String remarks20b;

 // 20C
 private String issuance20c;
 private String status20c;
 private String remarks20c;

 // 20D
 private String issuance20d;
 private String status20d;
 private String remarks20d;

 // 20E
 private String issuance20e;
 private String status20e;
 private String remarks20e;

 // 20F
 private String issuance20f;
 private String status20f;
 private String remarks20f;

 // 20H
 private String issuance20h;
 private String status20h;
 private String remarks20h;

//Final Handover
 private String finalHandoverDate;
 private String statusFinalHandover;
 private String remarksFinalHandover;

 // Act type toggle: "IRA" or "RFCTLARR"
 private String privateActType;

 // RFCTLARR Act, 2013 stages
 private String stage11Date;
 private String stage11Status;
 private String stage11Remarks;

 private String stage15Date;
 private String stage15Status;
 private String stage15Remarks;

 private String stage19Date;
 private String stage19Status;
 private String stage19Remarks;

 private String stage21Date;
 private String stage21Status;
 private String stage21Remarks;

 private String stage23Date;
 private String stage23Status;
 private String stage23Remarks;

 private String stage25Date;
 private String stage25Status;
 private String stage25Remarks;
 
 private String landPlanFileKey, jmSheetFileKey;
 private String landPlanFileName, jmSheetFileName;
 
 
}
