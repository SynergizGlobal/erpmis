package com.er.erbackend.activityregister.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

import com.fasterxml.jackson.annotation.JsonFormat;

// Body of PUT /api/activity-register/activities/{id}
public record EditActivityRequest(
        String unit, BigDecimal scope,
        @JsonFormat(pattern = "yyyy-MM-dd") LocalDate expectedStart,
        @JsonFormat(pattern = "yyyy-MM-dd") LocalDate expectedFinish,
        String reason, boolean confirmUnitChange) {}
