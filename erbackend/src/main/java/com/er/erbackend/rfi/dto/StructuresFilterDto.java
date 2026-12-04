package com.er.erbackend.rfi.dto;

import lombok.AllArgsConstructor;
import lombok.Data;

@Data
@AllArgsConstructor
public class StructuresFilterDto {

	private String contractId;
    private String structureTypeFk;
    private Integer structureId;
    private String structure;
}