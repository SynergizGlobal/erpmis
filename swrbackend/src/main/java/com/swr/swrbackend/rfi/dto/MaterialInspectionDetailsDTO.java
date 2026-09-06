package com.swr.swrbackend.rfi.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class MaterialInspectionDetailsDTO {

    private String material;

    private String inspectionQuantity;
}