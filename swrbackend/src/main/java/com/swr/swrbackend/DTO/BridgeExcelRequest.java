package com.swr.swrbackend.DTO;

import java.util.List;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class BridgeExcelRequest {
    private String project;
    private String contract;
    private String structureType;
    private String bridgeType;
    private String bridgeNumber;
    private String bridgeDetails;
    private String cost;
    private Integer noOfPiers;
    private List<PierRow> bridgePiers;
    private List<SpanRow> bridgeSpans;

 
}