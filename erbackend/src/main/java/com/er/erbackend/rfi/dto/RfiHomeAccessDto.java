package com.er.erbackend.rfi.dto;

import java.util.LinkedHashMap;
import java.util.Map;

import lombok.Data;

@Data
public class RfiHomeAccessDto {

    private boolean engineer;

    private boolean hasValidationPageAccess;

    private Map<String, Boolean> cardAccess = new LinkedHashMap<>();
}
