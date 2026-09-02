package com.swr.swrbackend.DTO;

import java.math.BigDecimal;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class MaterialItemImportDTO {
    private Integer rowNumber;      
    private String material;
    private String materialCode;
    private String specification;
    private String sizeType;
    private String unit;
    private BigDecimal quantity;
    private String remarks;
    private String errorMessage;
}