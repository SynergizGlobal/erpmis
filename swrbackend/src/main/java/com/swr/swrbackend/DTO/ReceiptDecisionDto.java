package com.swr.swrbackend.DTO;

import java.util.List;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ReceiptDecisionDto {
    private String receiptId;
    private String decision;             
    private String remarks;             
    private List<ItemDecisionDto> items;
}