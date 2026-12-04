package com.er.erbackend.entity;

import com.er.erbackend.enums.FrequencyBasis;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;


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

    @Column(name = "test_code", unique = true, length = 40)
    private String testCode;

    @Column(name = "test_category", length = 40)
    private String testCategory;

    @Column(name = "applicable_level", length = 40)
    private String applicableLevel;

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

    @Column(name = "frequency_quantity", precision = 14, scale = 3)
    private BigDecimal frequencyQuantity;

    @Column(name = "frequency_unit", length = 20)
    private String frequencyUnit;

    @Column(name = "period_days")
    private Integer periodDays;

    @Column(name = "mandatory_attachments", length = 300)
    private String mandatoryAttachments;

    @Column(name = "auto_generate")
    @Builder.Default
    private Boolean autoGenerate = true;

    @Column(name = "report_section", length = 100)
    private String reportSection;

    @Column(name = "report_sort")
    private Integer reportSort;

    @Column(name = "report_unit", length = 30)
    private String reportUnit;

    @Column(name = "report_frequency", length = 100)
    private String reportFrequency;

    @Column(name = "active", nullable = false)
    @Builder.Default
    private Boolean active = true;
}