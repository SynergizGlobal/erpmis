package com.swr.swrbackend.DTO;

import java.math.BigDecimal;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;


@Data
@NoArgsConstructor
@AllArgsConstructor
public class ReceiptItemViewDTO {
    private Integer itemId;
    private String materialCode;
    private String materialName;
    private String gradeSpec;
    private String sizeType;
    private String unit;
    private BigDecimal quantity;
    private String itemBatchLotNo;
    private String remarks;
    private BigDecimal verifiedQuantity;
    private String engineerItemRemarks;
    private String itemDecision;

}