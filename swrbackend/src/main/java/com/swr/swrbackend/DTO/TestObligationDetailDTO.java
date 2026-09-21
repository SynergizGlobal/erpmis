package com.swr.swrbackend.DTO;

import com.swr.swrbackend.enums.ContractorStatus;
import com.swr.swrbackend.enums.EngineerStatus;
import com.swr.swrbackend.enums.TestObligationSource;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

/**
 * Full detail payload for the "View / Update" screen and the Engineer Review
 * modal — the register list uses the lighter TestObligationDTO, this carries
 * everything needed to render Test Details / Contractor Submitted Details /
 * Attachments / Engineer Review sections in one call.
 */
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
    private String submittedByName;

    private EngineerStatus engineerStatus;
    private LocalDate reviewDate;
    private String reviewComments;
    private String reviewedByName;
    private Long ncrObservationId;

    private BigDecimal quantityFrom;
    private BigDecimal quantityTo;
    private Long retestOfObligationId;

    private List<AttachmentDTO> attachments;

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
