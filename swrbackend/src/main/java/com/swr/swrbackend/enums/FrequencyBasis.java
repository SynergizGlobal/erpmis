package com.swr.swrbackend.enums;

/**
 * Frequency basis configured on the Quality Test Master.
 * Drives which strategy the Test Generation Engine uses to create Test Obligations.
 * Matches "Frequency Types & Automatic Test Creation" reference table exactly.
 */
public enum FrequencyBasis {
    QUANTITY_BASED,   // e.g. 1 test / 5000 Cum
    PER_BATCH_LOT,    // 1 test per batch/lot
    PER_SOURCE,       // 1 test per source, only if not already tested
    WEEKLY_TIME,      // calendar based: week=7d, month=28d, quarter=84d, year=365d
    LENGTH_BASED,     // e.g. 1 test / 500 m, driven by approved work progress
    AREA_BASED,       // e.g. 1 test / 500 Sqm, driven by approved work progress
    PER_STRUCTURE,    // 1 test per structure/element (e.g. per pile)
    AS_REQUIRED       // manual, engineer-created only — never auto-generated
}
