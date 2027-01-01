package com.er.erbackend.rfi.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class MeasurementBoqDetailsDTO {
    private String id;
    private String activityName;
    private String billItemNo;
    private String billDescription;
    private String unit;
    private String scope;
    private String approvedTillDate;
    private String quantityUpdated;
}
