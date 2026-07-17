package com.swr.swrbackend.rfi.dto;

public interface RfiListDTO {

    Long getId();

    String getRfi_Id();

    String getProject();

    String getStructure();

    String getElement();

    String getActivity();

    String getAssignedPersonClient();

    String getCreatedBy();

    String getRfiDescription();

    // Corrected from getdateOfSubmission()
    String getDateOfSubmission();

    String getContractorSubmittedOn();

    String getInspectionStatus();

    String getStatus();

    String getApprovalStatus();

    String getValidationStatus();

    String getAction();

    String getImgClient();

    String getImgContractor();

    String getNameOfRepresentative();

    Boolean getRepresentativeReportingToContractor();

    String getMeasurementType();

    Double getTotalQty();

    String getContractId();

    String getTestResCon();

    String getTestResEngg();

    String getDateOfInspection();

    String getTimeOfInspection();

    String getProjectName();

    String getContractName();
}