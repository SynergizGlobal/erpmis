package com.er.erbackend.rfi.dto;

public interface ValidationDetailsProjection {

    Long getValidationId();

    Long getRfiId();

    String getRfiNumber();

    String getRfiCategory();

    String getProjectName();

    String getContractName();

    Boolean getRfiReOpened();

    String getReopenReason();
}