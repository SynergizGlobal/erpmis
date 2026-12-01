package com.er.erbackend.entity;

import com.er.erbackend.enums.ContractorStatus;
import com.er.erbackend.enums.EngineerStatus;
import com.er.erbackend.enums.TestObligationSource;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * A single row of the Quality Test Register: one generated test requirement,
 * from creation through contractor submission, engineer review and closure.
 * This is the central entity the whole workflow revolves around.
 */
@Entity
@Table(name = "test_obligation")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TestObligation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Human readable code, e.g. QT-2026-00198 */
    @Column(name = "obligation_code", unique = true, nullable = false, length = 40)
    private String obligationCode;

    /** Business project code (e.g. "P01") — NOT a numeric id, matches project_id across the wider PMIS app. */
    @Column(name = "project_id", nullable = false, length = 40)
    private String projectId;

    @Column(name = "section_id")
    private Long sectionId;

    /** Business contract code (e.g. "P05CN01") — NOT a numeric id, matches contract_id across the wider PMIS app. */
    @Column(name = "contract_id", nullable = false, length = 40)
    private String contractId;

    /** Natural key from Material Master (e.g. "IM-TEST-002") — NOT a numeric id. */
    @Column(name = "material_code", length = 40)
    private String materialCode;

    @Column(name = "material_name", length = 150)
    private String materialName;

    @Column(name = "quality_test_master_id", nullable = false)
    private Long qualityTestMasterId;

    @Column(name = "test_name", nullable = false, length = 150)
    private String testName;

    /** Where this obligation came from, for traceability */
    @Enumerated(EnumType.STRING)
    @Column(name = "generated_from", nullable = false, length = 30)
    private TestObligationSource generatedFrom;

    /** FK back to the source record: material_receipt.id, work_progress.id, structure.id, etc. */
    @Column(name = "source_reference_id")
    private Long sourceReferenceId;

    @Column(name = "batch_lot_no", length = 60)
    private String batchLotNo;

    /** "Test Scope" from the Create Test Obligation wizard: MATERIAL / WORK_ACTIVITY / STRUCTURE / LOCATION / OTHER. */
    @Column(name = "test_scope", length = 30)
    private String testScope;

    /** Free-text reference for non-material scopes (work activity description, structure ref, chainage, etc). */
    @Column(name = "scope_reference", length = 300)
    private String scopeReference;

    /** "Reason / Engineer Instruction" picked on the manual creation wizard. */
    @Column(name = "reason", length = 100)
    private String reason;

    /** Optional free-text instruction/reference note accompanying the reason. */
    @Column(name = "instruction_reference", length = 500)
    private String instructionReference;

    /** Mandatory remarks captured on manual creation — distinct from obligationBasisCoverage. */
    @Column(name = "remarks", length = 500)
    private String remarks;

    /**
     * Human-readable reason this obligation was generated, per the Test
     * Generation Engine spec — e.g. "1 per 5,000 Cum", "Per Batch",
     * "Week 34 (2026)", "Per Source", "Per Structure". Distinct from
     * obligationBasisCoverage, which stores the coverage range/location
     * (e.g. "0–5,000 Cum" or "Pile P-104"), not the rule itself.
     */
    @Column(name = "generation_reason", length = 150)
    private String generationReason;

    /**
     * Dedup key for PER_SOURCE ("has this source already been tested?") and
     * PER_STRUCTURE ("has this structure/element already been tested?")
     * generation rules — e.g. a supplier/quarry name, or a structure/pile
     * reference like "Pile P-104". Distinct from sourceReferenceId (a
     * numeric FK to the originating record), since the dedup check here is
     * against the logical source/structure identity, not one specific
     * receipt/event.
     */
    @Column(name = "source_key", length = 150)
    private String sourceKey;

    @Column(name = "obligation_basis_coverage", length = 150)
    private String obligationBasisCoverage;

    @Column(name = "quantity_from", precision = 14, scale = 3)
    private BigDecimal quantityFrom;

    @Column(name = "quantity_to", precision = 14, scale = 3)
    private BigDecimal quantityTo;

    @Column(name = "required_by_date")
    private LocalDate requiredByDate;

    // ---- Contractor submission ----
    @Enumerated(EnumType.STRING)
    @Column(name = "contractor_status", nullable = false, length = 20)
    @Builder.Default
    private ContractorStatus contractorStatus = ContractorStatus.PENDING;

    @Column(name = "test_date")
    private LocalDate testDate;

    @Column(name = "final_result", length = 500)
    private String finalResult;

    @Column(name = "contractor_remarks", length = 500)
    private String contractorRemarks;

    @Column(name = "submitted_by")
    private String submittedBy;

    @Column(name = "submitted_on")
    private LocalDateTime submittedOn;

    // ---- Engineer review ----
    @Enumerated(EnumType.STRING)
    @Column(name = "engineer_status", nullable = false, length = 20)
    @Builder.Default
    private EngineerStatus engineerStatus = EngineerStatus.PENDING;

    @Column(name = "reviewed_by")
    private String reviewedBy;

    @Column(name = "review_date")
    private LocalDate reviewDate;

    @Column(name = "review_comments", length = 500)
    private String reviewComments;

    /** Set only when engineerStatus = NCR_RAISED, links to the NcrObservation row */
    @Column(name = "ncr_observation_id")
    private Long ncrObservationId;

    /** For retest workflow: the obligation this one was regenerated from */
    @Column(name = "retest_of_obligation_id")
    private Long retestOfObligationId;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;
    
    
 // ---- RFI linkage (set when generated from an RFI) ----
    @Column(name = "rfi_id")
    private Long rfiId;

    @Column(name = "rfi_no", length = 100)
    private String rfiNo;

    @Column(name = "rfi_date")
    private LocalDate rfiDate;

    @Column(name = "rfi_activity", length = 150)
    private String rfiActivity;

    /** Structure Type / Structure / Component / Element / Chainage / Layer line from the RFI. */
    @Column(name = "rfi_location_details", length = 500)
    private String rfiLocationDetails;

    @Column(name = "rfi_description", columnDefinition = "TEXT")
    private String rfiDescription;

    @Column(name = "rfi_engineer", length = 150)
    private String rfiEngineer;

    @Column(name = "rfi_contractor", length = 150)
    private String rfiContractor;
    
}