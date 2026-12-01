package com.er.erbackend.DTO;

import com.er.erbackend.enums.ContractorStatus;
import com.er.erbackend.enums.EngineerStatus;
import com.er.erbackend.enums.TestObligationSource;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TestObligationDetailDTO {
    private Long id;
    private String obligationCode;
    private String materialName;
    private String batchLotNo;
    private String testName;
    private String testMethodStandard;
    private String acceptanceCriteria;
    private TestObligationSource generatedFrom;
    private String obligationBasisCoverage;
    private LocalDate requiredByDate;

    private ContractorStatus contractorStatus;
    private LocalDate testDate;
    private String finalResult;
    private String contractorRemarks;
    private LocalDateTime submittedOn;

    private EngineerStatus engineerStatus;
    private LocalDate reviewDate;
    private String reviewComments;
    private Long ncrObservationId;
    
 // ---- RFI linkage (set when the record was raised from an RFI) ----
    private Long rfiId;
    private String rfiNo;
    private LocalDate rfiDate;
    private String rfiActivity;
    private String rfiLocationDetails;
    private String rfiDescription;
    private String rfiEngineer;
    private String rfiContractor;

    /** 1 / 7 / 28 day entries - only for Cube Compressive Strength records. */
    private List<TestObligationStageDTO> stages;

    private BigDecimal quantityFrom;
    private BigDecimal quantityTo;
    private Long retestOfObligationId;

    private List<AttachmentDTO> attachments;
    private List<AttachmentDTO> engineerReviewAttachments;

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class AttachmentDTO {
        private Long id;
        private String fileName;
        private String filePath;
        private Long fileSizeKb;
    }
}