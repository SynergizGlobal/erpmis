package com.swr.swrbackend.DTO;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ReceiptDocumentViewDTO {
    private Integer docId;
    private Integer itemId;
    private String docType;
    private String filePath;
    private String fileName;      
    private String downloadUrl; 
    private String uploadedBy;
    private String uploadedOn;

}