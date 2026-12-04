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

    @Column(name = "obligation_code", unique = true, nullable = false, length = 40)
    private String obligationCode;

    @Column(name = "project_id", nullable = false, length = 40)
    private String projectId;

    @Column(name = "section_id")
    private Long sectionId;

    @Column(name = "contract_id", nullable = false, length = 40)
    private String contractId;

    @Column(name = "material_code", length = 40)
    private String materialCode;

    @Column(name = "material_name", length = 150)
    private String materialName;

    @Column(name = "quality_test_master_id", nullable = false)
    private Long qualityTestMasterId;

    @Column(name = "test_name", nullable = false, length = 150)
    private String testName;

    @Enumerated(EnumType.STRING)
    @Column(name = "generated_from", nullable = false, length = 30)
    private TestObligationSource generatedFrom;

    @Column(name = "source_reference_id")
    private Long sourceReferenceId;

    @Column(name = "batch_lot_no", length = 60)
    private String batchLotNo;

    @Column(name = "test_scope", length = 30)
    private String testScope;

    @Column(name = "scope_reference", length = 300)
    private String scopeReference;

    @Column(name = "reason", length = 100)
    private String reason;

    @Column(name = "instruction_reference", length = 500)
    private String instructionReference;

    @Column(name = "remarks", length = 500)
    private String remarks;

    @Column(name = "generation_reason", length = 150)
    private String generationReason;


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

    @Column(name = "ncr_observation_id")
    private Long ncrObservationId;

    @Column(name = "retest_of_obligation_id")
    private Long retestOfObligationId;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;


    @Column(name = "rfi_id")
    private Long rfiId;

    @Column(name = "rfi_no", length = 100)
    private String rfiNo;

    @Column(name = "rfi_date")
    private LocalDate rfiDate;

    @Column(name = "rfi_activity", length = 150)
    private String rfiActivity;

    @Column(name = "rfi_location_details", length = 500)
    private String rfiLocationDetails;

    @Column(name = "rfi_description", columnDefinition = "TEXT")
    private String rfiDescription;

    @Column(name = "rfi_engineer", length = 150)
    private String rfiEngineer;

    @Column(name = "rfi_contractor", length = 150)
    private String rfiContractor;

}