package com.er.erbackend.activityregister.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

import com.fasterxml.jackson.annotation.JsonFormat;

// One row of the Activity Register table (field names = what the React page reads).
// @JsonFormat: the project's JacksonConfig writes dates as arrays [2026, 9, 21],
// so dates are sent as text here ("2026-09-21").
public record ActivityRowDto(
        Integer activityId, String taskCode, String component, String componentId,
        String activityName, String unit, BigDecimal scope, BigDecimal completed, BigDecimal weightage,
        @JsonFormat(pattern = "yyyy-MM-dd") LocalDate baselineStart,
        @JsonFormat(pattern = "yyyy-MM-dd") LocalDate baselineFinish,
        @JsonFormat(pattern = "yyyy-MM-dd") LocalDate expectedStart,
        @JsonFormat(pattern = "yyyy-MM-dd") LocalDate expectedFinish,
        @JsonFormat(pattern = "yyyy-MM-dd") LocalDate actualStart,
        @JsonFormat(pattern = "yyyy-MM-dd") LocalDate actualFinish,
        @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss") LocalDateTime lastUpdatedOn,
        String status, int progressCount,
        String structureType, String structure) {}
