package com.swr.swrbackend.DTO;

import jakarta.validation.constraints.NotNull;
import lombok.*;

import java.time.LocalDate;

/** Payload for Contractor's "Test Submitted" step: test date, final result, remarks, attachments. */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ContractorResultSubmissionRequest {

    @NotNull
    private LocalDate testDate;

    @NotNull
    private String finalResult;

    private String contractorRemarks;

    @NotNull
    private String submittedBy;

    /** Attachment paths already uploaded via the file endpoint, linked in on submit */
    private java.util.List<String> attachmentPaths;
}
