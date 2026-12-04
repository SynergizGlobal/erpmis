package com.er.erbackend.entity;

import com.er.erbackend.enums.NcrStatus;
import com.er.erbackend.enums.NcrType;
import com.er.erbackend.enums.Severity;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDate;
import java.time.LocalDateTime;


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

    @Column(name = "applicable_requirement", length = 500)
    private String applicableRequirement;

    @Column(name = "project_id", length = 40)
    private String projectId;

    @Column(name = "section_id")
    private Long sectionId;

    @Column(name = "contract_id", length = 40)
    private String contractId;

    @Column(name = "location", length = 200)
    private String location;

    @Column(name = "source_type", length = 30)
    private String sourceType;

    @Column(name = "test_obligation_id")
    private Long testObligationId;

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

    @Column(name = "verified_by")
    private String verifiedBy;

    @Column(name = "verified_on")
    private LocalDateTime verifiedOn;

    @Column(name = "verification_remarks", length = 500)
    private String verificationRemarks;

    @Column(name = "retest_obligation_id")
    private Long retestObligationId;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @Transient
    public boolean isOverdue() {
        return targetClosureDate != null
                && targetClosureDate.isBefore(LocalDate.now())
                && (status == NcrStatus.OPEN || status == NcrStatus.RETURNED);
    }
}