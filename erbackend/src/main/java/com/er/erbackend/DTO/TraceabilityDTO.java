package com.er.erbackend.DTO;

import lombok.*;

import java.time.LocalDate;
import java.time.LocalDateTime;


@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TraceabilityDTO {

    private String generatedFrom;
    private Long sourceReferenceId;
    private String sourceKey;
    private String generationReason;
    private String batchLotNo;
    private String materialCode;
    private String materialName;

    private Long obligationId;
    private String obligationCode;
    private String testName;
    private String contractorStatus;
    private String engineerStatus;

    private LocalDate testDate;
    private String finalResult;
    private LocalDateTime submittedOn;

    private Long ncrId;
    private String ncrCode;
    private String ncrType;
    private String ncrSeverity;
    private String ncrStatus;
    private LocalDate ncrRaisedDate;

    private String correctiveActionTaken;
    private LocalDateTime correctiveActionSubmittedOn;

    private String verificationRemarks;
    private LocalDateTime verifiedOn;

    private Long retestObligationId;
    private String retestObligationCode;
    private String retestEngineerStatus;
}