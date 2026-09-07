package com.swr.swrbackend.DTO;

import java.time.LocalDate;
import java.util.List;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
 public class MaterialReceiptViewDTO {
    private String receiptId;
    private String projectId;
    private String projectName;
    private String sectionId;
    private String sectionName;
    private String contractId;
    private String contractShortName;
    private String sourceSupplier;
    private String batchLotNo;
    private String invoiceNo;
    private LocalDate deliveryDate;
    private String placeChainage;
    private String remarks;
    private String vehicleChallanNo;
    private String status;
    private String createdBy;
    private String createdOn;
    private String submittedBy;
    private String submittedOn;
    private String engineerId;
    private String engineerDecision;
    private String engineerRemarks;
    private String decisionOn;
    private Integer revisionNo;

    private List<ReceiptItemViewDTO> items;
    private List<ReceiptDocumentViewDTO> documents;

}