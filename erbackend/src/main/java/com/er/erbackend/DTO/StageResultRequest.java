package com.er.erbackend.DTO;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDate;

@Getter
@Setter
@NoArgsConstructor
public class StageResultRequest {
    private LocalDate testDate;
    private String resultValue;
    private String remarks;
    private String submittedBy;
}
