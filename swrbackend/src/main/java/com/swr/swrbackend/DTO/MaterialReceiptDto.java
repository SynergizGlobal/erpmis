package com.swr.swrbackend.DTO;

import java.time.LocalDate;
import java.util.List;

import org.springframework.web.multipart.MultipartFile;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class MaterialReceiptDto {
    private String receiptId; 
    private Integer sectionId;
    private String projectId;
    private String contractId;
    private String vehicleChallanNo; 
    private String sourceSupplier, batchLotNo, invoiceNo, placeChainage, remarks;
    private LocalDate deliveryDate;
    private String status;          
    private List<ReceiptItemDto> items;
    private List<ReceiptDocumentDto> documents;
    private MultipartFile[] receiptDocumentFiles;
}