package com.swr.swrbackend.rfi.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class WorkInspectionDetailsDTO {

    private String activityName;

    private String unit;

    private String scope;

    private String completedTillDate;

    private String inspectionQuantity;
}