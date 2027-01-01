package com.er.erbackend.rfi.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class MeasurementDTO {
	
	private Long id;

    private String measurementType;

    private Double L;

    private Double B;

    private Double H;

    private Double weight;

    @JsonProperty("units")
    private String units;

    private Integer No;

    private Double totalQty;

    private Integer activityIdFk;

    private String activityName;
    
    private String component;
    
    private String element;
    
    private String description;
    
    private String billItem; 
    
}