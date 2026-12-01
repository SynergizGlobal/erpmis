package com.er.erbackend.rfi.dto;

import lombok.AllArgsConstructor;
import lombok.Data;

@Data
@AllArgsConstructor
public class ContractFilterDto {

    private String contractId;

    private String contractName;
}