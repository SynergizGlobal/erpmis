package com.swr.swrbackend.DTO;

import java.time.LocalDateTime;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class ReceiptDocumentDto {
    private Integer docId;              
    private Integer itemId;            
    private String docType;          
    private String filePath;
    private Boolean mandatory;        
    private Integer uploadedBy;
    private LocalDateTime uploadedOn;
    private boolean markedForDeletion; 
    private boolean hasNewFile;
}