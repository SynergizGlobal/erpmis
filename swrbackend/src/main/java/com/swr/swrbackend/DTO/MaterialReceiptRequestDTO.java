package com.swr.swrbackend.DTO;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class MaterialReceiptRequestDTO {
    private String userId;
    private String userType;
    private String userRoleCode;
    private String userName;
    private MaterialReceiptDto receipt;
    
}