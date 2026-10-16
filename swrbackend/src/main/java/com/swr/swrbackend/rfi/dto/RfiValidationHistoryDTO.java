package com.swr.swrbackend.rfi.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class RfiValidationHistoryDTO {

    private Long id;
    private String validationType;
    private String validatorName;
    private String status;
    private String validatedOn;
    private String remarks;
    private String comment;
}