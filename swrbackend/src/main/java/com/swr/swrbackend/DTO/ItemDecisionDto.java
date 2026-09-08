package com.swr.swrbackend.DTO;

import java.math.BigDecimal;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ItemDecisionDto {
    private Integer itemId;
    private BigDecimal verifiedQuantity;
    private String engineerItemRemarks;
    private String itemDecision;
}