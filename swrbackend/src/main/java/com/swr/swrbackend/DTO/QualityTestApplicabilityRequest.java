package com.swr.swrbackend.DTO;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.*;

import java.math.BigDecimal;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class QualityTestApplicabilityRequest {

    @NotBlank
    private String projectId;
    private Long sectionId;

    @NotBlank
    private String contractId;

    @NotNull
    private Long qualityTestMasterId;

    private String applicableScope;
    private BigDecimal scopeQuantity;
    private String scopeUnit;

    private BigDecimal frequencyOverrideValue;
    private String frequencyOverrideUnit;

    private Boolean active;
}
