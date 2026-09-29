package com.swr.swrbackend.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.math.BigDecimal;
import java.time.LocalDateTime;


@Entity
@Table(name = "quality_test_applicability")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class QualityTestApplicability {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "project_id", nullable = false, length = 40)
    private String projectId;

    @Column(name = "section_id")
    private Long sectionId;

    @Column(name = "contract_id", nullable = false, length = 40)
    private String contractId;

    @Column(name = "quality_test_master_id", nullable = false)
    private Long qualityTestMasterId;

    @Column(name = "applicable_scope", length = 100)
    private String applicableScope;

    @Column(name = "scope_quantity", precision = 14, scale = 3)
    private BigDecimal scopeQuantity;

    @Column(name = "scope_unit", length = 20)
    private String scopeUnit;


    @Column(name = "frequency_override_value", precision = 14, scale = 3)
    private BigDecimal frequencyOverrideValue;

    @Column(name = "frequency_override_unit", length = 20)
    private String frequencyOverrideUnit;

    @Column(name = "active", nullable = false)
    @Builder.Default
    private Boolean active = true;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;
}
