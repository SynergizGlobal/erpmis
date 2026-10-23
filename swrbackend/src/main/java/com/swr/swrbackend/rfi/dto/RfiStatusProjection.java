package com.swr.swrbackend.rfi.dto;

public interface RfiStatusProjection {
    Long getId();      
    String getStatus();
    String getApprovalStatus();
    String getRfiId();
}
