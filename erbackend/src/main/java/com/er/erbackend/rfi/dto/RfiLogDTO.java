package com.er.erbackend.rfi.dto;



public interface RfiLogDTO {

    Long getId();

    String getRfiId();

    String getRfiCategory();

    String getStructure();
    
    String getComponent();
    
    String getDateOfInspection();
    String getDateOfSubmission();
    
    String getElement();

    String getRfiDescription();

    String getRfiRequestedBy();

    String getDepartment();

    String getPerson();

    String getDateRaised();

    String getConRespondedDate();

    String getEnggRespondedDate();

    String getEnggApproval();

    String getStatus();

    String getEStatus();

    String getNotes();

    String getValidationStatus();

    String getProject();

    String getWork();

    String getContract();

    String getNameOfRepresentative();

    String getTxnId();
    
    Boolean getIsRfiReOpened();
    
    String getIsRfiRequired();
}