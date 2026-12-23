package com.er.erbackend.rfi.dto;

import java.math.BigDecimal;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class RfiMeasurementDTO {
    private String measurementType;
    private BigDecimal length;
    private BigDecimal breadth;
    private BigDecimal height;
    private BigDecimal noOfItems;
    private BigDecimal weight;
    private String units;
    private BigDecimal totalQty;
    private String component;
    private String element;
    private String activityName;
}
