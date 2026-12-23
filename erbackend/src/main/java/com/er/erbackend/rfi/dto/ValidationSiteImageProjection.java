package com.er.erbackend.rfi.dto;

import java.time.LocalDateTime;

public interface ValidationSiteImageProjection {

    Long getId();

    String getImageFileName();

    String getOriginalFileName();

    String getUploadedBy();

    LocalDateTime getUploadedAt();
}