package com.er.erbackend.DTO;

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

    private String materialCode;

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
