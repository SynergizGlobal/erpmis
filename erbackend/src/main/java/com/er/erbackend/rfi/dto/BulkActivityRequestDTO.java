package com.er.erbackend.rfi.dto;

import java.util.List;

import lombok.Data;

@Data
public class BulkActivityRequestDTO {

    private String contractId;

    private Integer structureId;

    private String structureTypeId;
    
    private List<ComponentElementSelectionDTO> componentElementSelections;
}