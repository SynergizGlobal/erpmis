package com.er.erbackend.rfi.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class ActivityOptionResponseDTO {

    private Integer activityId;

    private String activityName;
    
    private String component;
    
    private String element;
}