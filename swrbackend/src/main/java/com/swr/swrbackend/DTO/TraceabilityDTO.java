package com.swr.swrbackend.DTO;

import lombok.*;

import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * The full chain: Material Receipt (partial — see note) → Batch/Lot →
 * Quality Test Obligation → Test Result → NCR/Observation → Corrective
 * Action → Closure. Per the spec's own example:
 * MR-2026-0001 → Batch BS-001 → QT-2026-0012 → Test Result → NCR-2026-0045 → Corrective Action → Closure
 *
 * NOTE: sourceReferenceId is the raw internal id of whatever record
 * triggered this obligation (a Material Receipt line item, in the
 * MATERIAL_RECEIPT case) — this service has no visibility into the real
 * Material Receipt table to resolve that id into a human-readable code
 * like "MR-2026-0001". Everything from batchLotNo onward is fully resolved.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TraceabilityDTO {

    // ---- Source event ----
    private String generatedFrom;
    private Long sourceReferenceId;
    private String sourceKey;
    private String generationReason;
    private String batchLotNo;
    private String materialCode;
    private String materialName;

    // ---- Test Obligation ----
    private Long obligationId;
    private String obligationCode;
    private String testName;
    private String contractorStatus;
    private String engineerStatus;

    // ---- Test Result ----
    private LocalDate testDate;
    private String finalResult;
    private LocalDateTime submittedOn;

    // ---- NCR/Observation (if any) ----
    private Long ncrId;
    private String ncrCode;
    private String ncrType;
    private String ncrSeverity;
    private String ncrStatus;
    private LocalDate ncrRaisedDate;

    // ---- Corrective Action (if any) ----
    private String correctiveActionTaken;
    private LocalDateTime correctiveActionSubmittedOn;

    // ---- Verification / Closure (if any) ----
    private String verificationRemarks;
    private LocalDateTime verifiedOn;

    // ---- Retest (if any — from a Return for Further Action) ----
    private Long retestObligationId;
    private String retestObligationCode;
    private String retestEngineerStatus;
}