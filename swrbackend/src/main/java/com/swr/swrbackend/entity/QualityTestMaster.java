package com.swr.swrbackend.entity;

import com.swr.swrbackend.enums.FrequencyBasis;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;

/**
 * Configuration record: which test applies to which material, at what
 * frequency, and how it should be generated. Read by the Test Generation
 * Engine — never written to by contractors.
 */
@Entity
@Table(name = "quality_test_master")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class QualityTestMaster {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Natural key from Material Master (e.g. "IM-TEST-002") — NOT a numeric id. Null for group-based tests. */
    @Column(name = "material_code", length = 40)
    private String materialCode;

    @Column(name = "material_group", length = 100)
    private String materialGroup;

    @Column(name = "test_name", nullable = false, length = 150)
    private String testName;

    @Column(name = "test_method_standard", length = 150)
    private String testMethodStandard;

    @Column(name = "acceptance_criteria", length = 300)
    private String acceptanceCriteria;

    @Enumerated(EnumType.STRING)
    @Column(name = "frequency_basis", nullable = false, length = 30)
    private FrequencyBasis frequencyBasis;

    /** e.g. 5000 for "1 test / 5000 Cum" under QUANTITY_BASED */
    @Column(name = "frequency_quantity", precision = 14, scale = 3)
    private BigDecimal frequencyQuantity;

    @Column(name = "frequency_unit", length = 20)
    private String frequencyUnit;

    /** For WEEKLY_TIME: number of days in the period (7=week, 28=month, 84=quarter, 365=year) */
    @Column(name = "period_days")
    private Integer periodDays;

    @Column(name = "mandatory_attachments", length = 300)
    private String mandatoryAttachments;

    @Column(name = "active", nullable = false)
    @Builder.Default
    private Boolean active = true;
}