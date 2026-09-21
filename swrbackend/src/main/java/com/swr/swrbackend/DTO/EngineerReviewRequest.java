package com.swr.swrbackend.DTO;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.*;

import java.time.LocalDate;

/**
 * Payload for the "Engineer Review & Approval" modal decision:
 * Approve / Return for Correction / Raise NCR or Observation.
 * Per spec: reviewComments is mandatory for Return and Raise NCR, optional
 * for Approve — validated in the service layer, not with @NotBlank here.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class EngineerReviewRequest {

    @NotNull
    private LocalDate reviewDate;

    @NotNull
    private String reviewedBy;

    private String reviewComments;

    /** APPROVE / RETURN_FOR_CORRECTION / RAISE_NCR */
    @NotBlank
    private String decision;

    // ---- Populated only when decision = RAISE_NCR; carried into the new NcrObservation ----
    private String ncrDescription;
    /** NCR or OBSERVATION; defaults to NCR when omitted */
    private String ncrType;
    /** CRITICAL / MAJOR / MODERATE / MINOR */
    private String severity;
    /** Mandatory (per spec) when ncrType = NCR */
    private String applicableRequirement;
    private String location;
    private String responsibleContractorId;
    private String correctiveActionRequired;
    private LocalDate targetClosureDate;
}
