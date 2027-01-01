package com.er.erbackend.rfi.dto;

import java.math.BigDecimal;

public interface RfiDTO {

    Long getId();
    
    String getInspectionMode();

    String getRfi_Id();

    String getProject();

    String getContract();
        
    String getMaterials();
    
    String getMaterialTestNames();

    String getStructureType();

    String getStructure();
    
    String getComponent();
    
    String getElement();
    
    String getChainageFrom();
    
    String getChainageTo();
    
    String getLayer();
    
    String getLocation();
    
    String getIsRfiRequired();
    
    String getBillItem();

    String getActivity();

    String getRfiDescription();

    String getDescription();

    String getChainage();

    String getConLocation();

    String getEngineerLocation();

    String getTimeOfInspection();

    String getDateOfInspection();
    
    String getDateOfSubmission();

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
    
    String getFddTestPitNos();

    BigDecimal getFieldCompactionPercentage();

    String getManpowerDeployment();

    String getMpDeploymentDetails();
    
    String getAuthorityEngineer();
    
}