package com.swr.swrbackend.enums;

/**
 * Per spec "Status Model" for NCR/Observation. Overdue is intentionally NOT a
 * status here — it's computed as an alert flag (target date passed while
 * status is still OPEN/RETURNED), never persisted as a workflow state.
 */
public enum NcrStatus {
    OPEN,
    ACTION_SUBMITTED,
    RETURNED,
    CLOSED
}
