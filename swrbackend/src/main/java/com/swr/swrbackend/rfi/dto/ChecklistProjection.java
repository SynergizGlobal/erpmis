package com.swr.swrbackend.rfi.dto;

public interface ChecklistProjection {
    Long getId();
    Long getChecklistId();
    String getEnclosername();
    String getRfidescription();
    String getAction();
    String getChecklisttitle();
    String getChecklistDescription();
}