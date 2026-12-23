package com.er.erbackend.activityregister.dto;

import java.time.LocalDateTime;
import java.util.List;

import com.fasterxml.jackson.annotation.JsonFormat;

// One row of "See Revisions" (R1, R2, R3 ...); date sent as text, see ActivityRowDto
public record RevisionDto(
        int revisionNo,
        @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss") LocalDateTime changedAt,
        String changedBy, String action,
        List<ChangeDto> changes, String reason) {}
