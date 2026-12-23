package com.er.erbackend.rfi.dto;

import java.time.LocalDateTime;

public interface ValidationFileProjection {

    Long getId();

    String getFileName();

    String getOriginalFileName();

    String getDescription();

    String getUploadedBy();

    LocalDateTime getUploadedAt();
}