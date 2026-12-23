package com.er.erbackend.rfi.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class RfiAttachmentDTO {

    private String fileDescription;

    private String attachmentFileName;
    
    private String uploadedBy;
}