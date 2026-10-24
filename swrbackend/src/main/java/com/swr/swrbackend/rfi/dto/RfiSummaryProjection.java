package com.swr.swrbackend.rfi.dto;

/*
 * Spring Data projection interface.
 * Lombok does not generate interface accessor methods, so keep these getters explicit.
 */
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
    String getStructure();
    String getRfiDescription();
    String getChainageFrom();
    String getChainageTo();
    String getInspectedBy();
    String getVerifiedBy();
    String getValidatedByPM();
    String getValidatedByTL();
    String getValidatedBySSE();
    String getValidatedByAXEN();
    String getValidatedByDyCE();
}
