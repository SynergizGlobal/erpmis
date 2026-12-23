package com.er.erbackend.activityregister.dto;

// One contract the user may open in Activity Register (Project / Contract dropdowns)
public record ContractOptionDto(String contractId, String contractShortName, String projectId, String projectName) {}
