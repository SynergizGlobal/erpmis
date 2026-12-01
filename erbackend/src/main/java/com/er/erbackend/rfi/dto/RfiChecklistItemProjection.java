package com.er.erbackend.rfi.dto;

public interface RfiChecklistItemProjection {
    Long getId();
    String getDescription();
    String getContractorStatus();
    String getEngineerStatus();
    String getContractorRemark();
    String getAeRemark();
    String getRfiDescriptionIdFk();
    String getEnclosureIdFk();
    String getRfiDescription();
    String getEnclosure();
}
