package com.swr.swrbackend.rfi.dto;

import com.swr.swrbackend.rfi.constants.EnumValidation;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class RfiValidateDTO {
    private Long long_rfi_id;
    private Long long_rfi_validate_id;
    private String remarks;
    private EnumValidation action;
    private String comment;
    private String validatedByUserId;
    private String validatedByUserName;

    
}