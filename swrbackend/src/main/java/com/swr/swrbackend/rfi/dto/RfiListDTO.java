package com.swr.swrbackend.rfi.dto;

public interface RfiListDTO {

    Long getId();

    String getRfiCategory();

    String getRfi_Id();

    String getProjectName();

    String getStructure();

    String getStructureType();
    
    String getIsRfiRequired();

    String getInspectionMode();
    
    Integer getItem();

    String getMaterials();

    String getElement();

    String getActivity();

    String getAssignedPersonClient();

    String getCreatedBy();

    String getRfiDescription();

    String getDateOfSubmission();

    String getContractorSubmittedOn();

    String getInspectionStatus();

    String getStatus();

    String getApprovalStatus();

    String getValidationStatus();

    String getAction();

    String getNameOfRepresentative();

    String getMeasurementType();

    Double getTotalQty();

    String getContractId();

    String getContractName();

    String getTestResCon();

    String getTestResEngg();

    String getDateOfInspection();

    String getTimeOfInspection();
}