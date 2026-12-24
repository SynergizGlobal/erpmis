package com.er.erbackend.activityregister.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

import com.fasterxml.jackson.annotation.JsonFormat;

// One RFI in the "Linked RFIs" tab of View (dates sent as text, see ActivityRowDto)
public record LinkedRfiDto(
        Long rfiId, String rfiNumber,
        @JsonFormat(pattern = "yyyy-MM-dd") LocalDate inspectionDate,
        @JsonFormat(pattern = "yyyy-MM-dd") LocalDate closedDate,
        String inspectedBy, String closedBy, BigDecimal quantity, String remarks, String status) {}
