package com.er.erbackend.DTO;

import lombok.*;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TestObligationStageDTO {
    private Long id;
    private String stageLabel;
    private Integer dayOffset;
    private LocalDate dueDate;
    private LocalDate testDate;
    private String resultValue;
    private String remarks;
    private String status;
    private String submittedBy;
    private LocalDateTime submittedOn;
}