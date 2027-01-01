package com.er.erbackend.rfi.dto;

public interface RfiSummaryProjection {
    Long getId();
    String getRfiNo();
    String getProjectId();
    String getProjectName();
    String getContractId();
    String getContractName();
    String getRfiCategory();
    String getDateOfSubmission();
    String getDateOfInspection();
    String getActivityDetails();
    String getMaterials();
    String getStructureType();
    String getStructure();
    String getComponent();   
    String getElement();    
    String getRfiDescription();
    String getChainageFrom();
    String getChainageTo();
    String getLayer();
    String getRaisedBy();    
    String getInspectedBy();
    String getVerifiedBy();
    String getValidatedByPM();
    String getValidatedByTL();
    String getValidatedBySSE();
    String getValidatedByAXEN();
    String getValidatedByDyCE();
    String getRfiStatus();
}
