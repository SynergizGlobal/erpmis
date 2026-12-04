
package com.er.erbackend.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(
    name = "epc_bill_bank",
    schema = "dbo",
    uniqueConstraints = @UniqueConstraint(
        name = "uk_epc_bill_contract",
        columnNames = {"contract_id", "bill_no"}
    )
)
@Data
@AllArgsConstructor
@NoArgsConstructor
public class EpcBillBank {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "project_id")
    private String projectId;

    @Column(name = "contract_id")
    private String contractId;

    @Column(name = "contract_short_name")
    private String contractShortName;

    @Column(name = "bill_no")
    private String billNo;

    @Column(name = "bill_date")
    private LocalDate billDate;

    @Column(name = "bill_type")
    private String billType;

    @Column(name = "ipc_no")
    private String ipcNo;

    @Column(name = "ipc_period")
    private String ipcPeriod;

    @Column(name = "loa_no")
    private String loaNo;

    @Column(name = "agreement_no")
    private String agreementNo;

    @Column(name = "work_name", columnDefinition = "TEXT")
    private String workName;

    @Column(name = "current_stage")
    private String currentStage;

    @Column(name = "certified_by")
    private String certifiedBy;

    @Column(name = "co6_number")
    private String co6Number;

    @Column(name = "co6_date")
    private LocalDate co6Date;

    @Column(name = "paid_amount")
    private BigDecimal paidAmount;

    @Column(name = "paid_date")
    private LocalDate paidDate;

    @Column(name = "return_reason", columnDefinition = "TEXT")
    private String returnReason;

    @Column(name = "return_date")
    private LocalDate returnDate;

    @Column(name = "processing_mode")
    private String processingMode;

    @Column(name = "source_file")
    private String sourceFile;

    @Column(name = "uploaded_month")
    private String uploadedMonth;

    @Column(name = "uploaded_by")
    private String uploadedBy;

    @Column(name = "uploaded_at")
    private LocalDateTime uploadedAt;

    @Column(name = "updated_by")
    private String updatedBy;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @PrePersist
    public void onCreate() {
        uploadedAt = LocalDateTime.now();
    }
}
