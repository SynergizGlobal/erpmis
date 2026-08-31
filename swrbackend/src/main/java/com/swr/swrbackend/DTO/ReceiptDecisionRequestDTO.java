package com.swr.swrbackend.DTO;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class ReceiptDecisionRequestDTO {
    private String userId;
    private String userType;
    private String userRoleCode;
    private String userName;
    private ReceiptDecisionDto decision;
}
