package com.swr.swrbackend.rfi.dto;


public interface RfiDTO {

    Long getId();

    String getRfi_Id();

    String getProject();

    String getContract();

    String getStructureType();

    String getStructure();

    String getActivity();

    String getRfiDescription();

    String getDescription();

    String getChainage();

    String getConLocation();

    String getEngineerLocation();

    String getTimeOfInspection();

    String getDateOfInspection();

    String getNameOfRepresentative();

    String getRfiCategory();

    String getRfiRequired();

    String getConWorkStatus();

    String getEnggWorkStatus();
    
    Long getConInspectionId();
    
    Long getEnggInspectionId();

    String getConSiteImgs();

    String getEnggSiteImgs();

    String getConDescriptionEnclosure();

    String getEnggDescriptionEnclosure();

    String getRectifyMessage();

    String getTestInSiteOrLab();

    String getTestReport();

    String getInspectionStatus();

    String getAeRemarks();
    
    String getESignStatus();
}