package com.er.erbackend.activityregister.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

import com.fasterxml.jackson.annotation.JsonFormat;

// One row of the Clear Actuals popup: this activity's progress quantity from one RFI.
// key    = what the popup sends back: the RFI's id, or "MANUAL" for progress not created by an RFI
// source = RFI (RFI exists) / RFI_NOT_FOUND (RFI row no longer exists) / MANUAL
// otherActivities = how many other activities still have quantity from this RFI
//                   (> 0 means the RFI is only cleared for this activity, not rejected)
public record ClearableRfiDto(
        String key, String source, Long rfiId, String rfiNumber,
        @JsonFormat(pattern = "yyyy-MM-dd") LocalDate inspectionDate,
        @JsonFormat(pattern = "yyyy-MM-dd") LocalDate closedDate,
        String inspectedBy, String closedBy, BigDecimal quantity, String remarks, String status,
        int otherActivities) {}
