package com.er.erbackend.enums;

/** What triggered creation of a Test Obligation (used for traceability). */
public enum TestObligationSource {
    MATERIAL_RECEIPT,
    WORK_PROGRESS,
    WEEKLY_SCHEDULE,
    SOURCE_APPROVAL,
    STRUCTURE_FOUNDATION,
    MANUAL, PER_SOURCE, PER_STRUCTURE,
    RFI
}
