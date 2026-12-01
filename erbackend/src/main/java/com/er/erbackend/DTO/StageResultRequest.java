package com.er.erbackend.DTO;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDate;

/** Contractor entry for one stage (1 / 7 / 28 day) of a Cube Compressive Strength record. */
@Getter
@Setter
@NoArgsConstructor
public class StageResultRequest {
    private LocalDate testDate;
    /** Reported strength, e.g. "12.4 N/mm2". */
    private String resultValue;
    private String remarks;
    private String submittedBy;
}
