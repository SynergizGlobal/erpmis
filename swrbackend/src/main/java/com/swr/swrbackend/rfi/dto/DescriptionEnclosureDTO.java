package com.swr.swrbackend.rfi.dto;

public interface DescriptionEnclosureDTO {

    Long getRfiId();

    Long getRfiDescriptionId();

    String getRfiDescription();

    Long getEnclosureId();

    String getEncloserName();

    String getAction();
    
    String getEnclosureUploadedFileId();

    String getEnclosureUploadedFile();
}