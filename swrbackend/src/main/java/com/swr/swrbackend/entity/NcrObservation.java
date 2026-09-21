package com.swr.swrbackend.entity;

import com.swr.swrbackend.enums.NcrStatus;
import com.swr.swrbackend.enums.NcrType;
import com.swr.swrbackend.enums.Severity;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * Non-Conformance Report / Observation. One register for all quality-related
 * non-conformances and observations, raised from Quality Test Review,
 * Inspection/Site Observation, or manually. Drives Corrective Action ->
 * Verification -> Closure and can spawn a linked retest Test Obligation.
 *
 * Matches "NCR / Observation Data Fields" and "Status Model" from spec.
 */
@Entity
@Table(name = "ncr_observation")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class NcrObservation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "ncr_code", unique = true, nullable = false, length = 40)
    private String ncrCode;

    @Enumerated(EnumType.STRING)
    @Column(name = "ncr_type", nullable = false, length = 20)
    private NcrType ncrType;

    @Enumerated(EnumType.STRING)
    @Column(name = "severity", nullable = false, length = 20)
    private Severity severity;

    @Column(name = "description", nullable = false, length = 1000)
    private String description;

    /** Mandatory for NCR; captured where relevant for Observation. Spec / drawing / method statement / contract / submittal. */
    @Column(name = "applicable_requirement", length = 500)
    private String applicableRequirement;

    /** Business project code (e.g. "P01") — NOT a numeric id, matches project_id across the wider PMIS app. */
    @Column(name = "project_id", length = 40)
    private String projectId;

    @Column(name = "section_id")
    private Long sectionId;

    /** Business contract code (e.g. "P05CN01") — NOT a numeric id, matches contract_id across the wider PMIS app. */
    @Column(name = "contract_id", length = 40)
    private String contractId;

    /** Chainage, structure, work area, or other applicable location */
    @Column(name = "location", length = 200)
    private String location;

    /** "Source Reference": Test ID, Material Receipt ID, Inspection ID etc. Null for a fully manual NCR. */
    @Column(name = "source_type", length = 30)
    private String sourceType; // TEST_OBLIGATION / MATERIAL_RECEIPT / INSPECTION / MANUAL

    @Column(name = "test_obligation_id")
    private Long testObligationId;

    /** References material_receipt.receipt_id (a string business code, e.g. "MHMRL-PKG-01-IM-TEST-002-0001") — NOT a numeric id. */
    @Column(name = "material_receipt_id", length = 60)
    private String materialReceiptId;

    @Column(name = "raised_by", nullable = false)
    private String raisedBy;

    @Column(name = "raised_date", nullable = false)
    private LocalDate raisedDate;

    @Column(name = "responsible_contractor_id")
    private String responsibleContractorId;

    @Column(name = "corrective_action_required", length = 1000)
    private String correctiveActionRequired;

    @Column(name = "target_closure_date")
    private LocalDate targetClosureDate;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 20)
    @Builder.Default
    private NcrStatus status = NcrStatus.OPEN;

    // ---- Contractor response ----
    @Column(name = "corrective_action_taken", length = 1000)
    private String correctiveActionTaken;

    @Column(name = "submitted_by")
    private String submittedBy;

    @Column(name = "submitted_on")
    private LocalDateTime submittedOn;

    // ---- Engineer verification ----
    @Column(name = "verified_by")
    private String verifiedBy;

    @Column(name = "verified_on")
    private LocalDateTime verifiedOn;

    @Column(name = "verification_remarks", length = 500)
    private String verificationRemarks;

    /** New TestObligation created as a retest when verification requires further action */
    @Column(name = "retest_obligation_id")
    private Long retestObligationId;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    /** Computed, never persisted as a status: target date passed while still Open/Returned. */
    @Transient
    public boolean isOverdue() {
        return targetClosureDate != null
                && targetClosureDate.isBefore(LocalDate.now())
                && (status == NcrStatus.OPEN || status == NcrStatus.RETURNED);
    }
}