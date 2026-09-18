package com.swr.swrbackend.reference.model;

import java.math.BigDecimal;
import java.util.Map;
import java.util.Set;

public final class QualityTestMasterRules {
    private QualityTestMasterRules() {
    }

    public enum FrequencyBasis {
        QUANTITY_BASED, PER_BATCH_LOT, PER_SOURCE, WEEKLY_TIME,
        LENGTH_BASED, AREA_BASED, PER_STRUCTURE, AS_REQUIRED
    }

    public static final Set<String> UNITS = Set.of("Cum", "m", "Sqm", "MT", "Bag");
    public static final BigDecimal MAX_QUANTITY = new BigDecimal("99999999999.999");
    public static final Map<String, Integer> TEXT_LIMITS = Map.of(
            "materialCode", 40, "materialGroup", 100, "testName", 150,
            "testMethodStandard", 150, "acceptanceCriteria", 300,
            "frequencyBasis", 30, "frequencyUnit", 20, "mandatoryAttachments", 300);
}
