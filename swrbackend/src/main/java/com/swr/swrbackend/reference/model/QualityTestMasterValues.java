package com.swr.swrbackend.reference.model;

import java.math.BigDecimal;

public record QualityTestMasterValues(
        String materialCode, String materialGroup, String testName,
        String testMethodStandard, String acceptanceCriteria, String frequencyBasis,
        BigDecimal frequencyQuantity, String frequencyUnit, Integer periodDays,
        String mandatoryAttachments, Boolean active) {
}
