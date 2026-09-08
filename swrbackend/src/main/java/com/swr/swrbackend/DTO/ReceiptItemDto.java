package com.swr.swrbackend.DTO;

import java.math.BigDecimal;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;


@Data
@NoArgsConstructor
@AllArgsConstructor
public class ReceiptItemDto {
    private Integer itemId;              // null on create, populated on edit
    private String materialCode;
    private String gradeSpec;
    private String sizeType;
    private String unit;
    private BigDecimal quantity;
    private String itemBatchLotNo;       // nullable — overrides header batch/lot if set
    private String remarks;
    private String itemDecision;

    // engineer-filled fields (slide 15 / decision flow) — null when Contractor is saving,
    // populated when Engineer's /decision payload includes item verification
    private BigDecimal verifiedQuantity;
    private String engineerItemRemarks;
}