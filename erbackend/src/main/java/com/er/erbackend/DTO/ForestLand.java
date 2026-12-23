package com.er.erbackend.DTO;

import java.lang.reflect.Field;
import java.util.List;

import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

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
public class ForestLand {


    private String id;
    private String laIdFk;
    private String district;
    private String taluka;
    private String village;
    private String collector;
    private String areaRequired; // DAO uses setDouble
    private String chainageFrom;
    private String chainageTo;
    private String submissionOfProposal;
    private String physicalVerification;
    private String firstStageClearance;
    private Double valuation; // DAO uses setDouble
    private Double payment; // DAO uses setDouble
    private String paymentDate;
    private String possession;
   
    
    
 // In ForestLand.java, GovernmentLand.java, PrivateLand.java
    @JsonProperty("section")
    private String section;

    @JsonProperty("sectionTdc")
    private String sectionTdc;

    @JsonProperty("sectionLengthKm")
    private Double sectionLengthKm;

    @JsonProperty("stationStart")
    private String stationStart;

    @JsonProperty("stationEnd")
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
    private String surveyNumbers;
    
    private String landPlanFileKey, jmSheetFileKey;
    private String landPlanFileName, jmSheetFileName;

}
