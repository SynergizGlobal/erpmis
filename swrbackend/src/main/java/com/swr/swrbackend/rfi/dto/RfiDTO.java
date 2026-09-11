package com.swr.swrbackend.rfi.dto;

public interface RfiDTO {

    Long getId();
    
    String getInspectionMode();

    String getRfi_Id();

    String getProject();

    String getContract();
    
    String getItem();
    
    String getMaterials();

    String getStructureType();

    String getStructure();
    
    String getComponent();
    
    String getElement();
    
    String getChainageFrom();
    
    String getChainageTo();
    
    String getLayer();
    
    String getLocation();
    
    String getIsRfiRequired();

    String getActivity();

    String getRfiDescription();

    String getDescription();

    String getChainage();

    String getConLocation();

    String getEngineerLocation();

    String getTimeOfInspection();

    String getDateOfInspection();

    String getCreatedAt();

    String getNameOfRepresentative();

    String getRfiCategory();

    String getConWorkStatus();

    String getEnggWorkStatus();

    String getConSiteImgs();

    String getEnggSiteImgs();

    String getConDescriptionEnclosure();

    String getEnggDescriptionEnclosure();

    String getConSupDocs();

    String getEnggSupDocs();

    String getRectifyMessage();

    String getTestInSiteOrLab();

    String getTestReport();

    String getInspectionStatus();

    String getAeRemarks();

    String getESignStatus();

    Long getConInspectionId();

    Long getEnggInspectionId();
    
    String getContractorName();
    
    String getContractorSubmittedOn();
}