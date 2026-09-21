package com.swr.swrbackend.DTO;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.*;

import java.time.LocalDate;

/** Payload for "Create Test Obligation" (AS_REQUIRED / manual trigger) button on the register page. */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ManualTestObligationRequest {

    /** Business project code (e.g. "P01") — NOT a numeric id, matches project_id across the wider PMIS app. */
    @NotNull
    private String projectId;
    private Long sectionId;

    /** Business contract code (e.g. "P05CN01") — NOT a numeric id, matches contract_id across the wider PMIS app. */
    @NotNull
    private String contractId;

    /** MATERIAL / WORK_ACTIVITY / STRUCTURE / LOCATION / OTHER — from wizard step 1. */
    @NotBlank
    private String testScope;

    /** Natural key from Material Master (e.g. "IM-TEST-002") — NOT a numeric id. Only set when testScope = MATERIAL. */
    private String materialCode;
    private String materialName;

    /** Free-text reference for non-material scopes (work activity description, structure ref, chainage, etc). */
    private String scopeReference;

    private String locationChainage;

    @NotNull
    private Long qualityTestMasterId;

    /** "Reason / Engineer Instruction" picked in wizard step 2. */
    @NotBlank
    private String reason;

    private String instructionReference;

    private String batchLotNo;

    /** Mandatory remarks from wizard step 3. */
    @NotBlank
    private String remarks;

    private String obligationBasisCoverage;
    private LocalDate requiredByDate;
    private String createdBy;
}