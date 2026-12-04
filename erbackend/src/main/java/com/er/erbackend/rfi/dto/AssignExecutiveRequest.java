package com.er.erbackend.rfi.dto;

import java.util.List;
import lombok.Data;

@Data
public class AssignExecutiveRequest {

    private List<String> contract;
    private List<String> contractId;

    private List<StructureMappingDto> structureMappings;

    private String assignedPersonClient;

    private String department;
    private String userId;
}