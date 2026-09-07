package com.swr.swrbackend.DTO;

import java.time.LocalDate;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class MaterialReceiptListRequestDTO {

    // used directly by /view/{receiptId}
    private String userId;
    private String userType;
    private String userRoleCode;

    // filter fields used by /list (already present per your JSON output)
    private String projectId;
    private String sectionId;
    private String contractId;
    private String materialCode;
    private String status;
    private String search;
    private Integer page;
    private Integer pageSize;
    private LocalDate deliveryDateFrom;
    private LocalDate deliveryDateTo;
    
}

