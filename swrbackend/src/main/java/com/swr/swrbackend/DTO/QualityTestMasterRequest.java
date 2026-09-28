package com.swr.swrbackend.DTO;

import jakarta.validation.constraints.NotBlank;
import lombok.*;

import java.math.BigDecimal;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class QualityTestMasterRequest {

    @NotBlank
    private String testCode;

    @NotBlank
    private String testName;

    private String testCategory;
    private String testMethodStandard;
    private String applicableLevel;

    /** Only meaningful when applicableLevel = MATERIAL. */
    private String materialCode;

    /** Only meaningful for non-material applicable levels. */
    private String materialGroup;

    @NotBlank
    private String frequencyBasis;

    private BigDecimal frequencyQuantity;
    private String frequencyUnit;
    private Integer periodDays;
    private String acceptanceCriteria;
    private Boolean autoGenerate;
    private String mandatoryAttachments;
    private Boolean active;
}
