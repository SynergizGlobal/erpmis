package com.er.erbackend.DTO;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.*;

import java.time.LocalDate;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ManualTestObligationRequest {

    @NotNull
    private String projectId;
    private Long sectionId;

    @NotNull
    private String contractId;

    @NotBlank
    private String testScope;

    private String materialCode;
    private String materialName;

    private String scopeReference;

    private String locationChainage;

    @NotNull
    private Long qualityTestMasterId;

    @NotBlank
    private String reason;

    private String instructionReference;

    private String batchLotNo;

    @NotBlank
    private String remarks;

    private String obligationBasisCoverage;
    private LocalDate requiredByDate;
    private String createdBy;
}