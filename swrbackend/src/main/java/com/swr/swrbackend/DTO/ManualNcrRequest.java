package com.swr.swrbackend.DTO;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.*;

import java.time.LocalDate;

/**
 * "Manual NCR / Observation" — authorized Engineer/PMC raises one for a field
 * issue with no originating PMIS transaction (Inspection / Site Observation, or fully manual).
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ManualNcrRequest {

    /** Business project code (e.g. "P01") — NOT a numeric id. */
    @NotBlank
    private String projectId;
    private Long sectionId;

    /** Business contract code (e.g. "P05CN01") — NOT a numeric id. */
    @NotBlank
    private String contractId;

    /** NCR or OBSERVATION */
    @NotBlank
    private String ncrType;

    /** CRITICAL / MAJOR / MODERATE / MINOR */
    @NotBlank
    private String severity;

    @NotBlank
    private String description;

    /** Mandatory when ncrType = NCR */
    private String applicableRequirement;

    @NotBlank
    private String location;

    /** Business user code (e.g. "PMIS_CO_001") — NOT a numeric id. */
    private String responsibleContractorId;
    private String correctiveActionRequired;
    private LocalDate targetClosureDate;

    /** Business user code (e.g. "PMIS_CO_001") — NOT a numeric id. */
    @NotBlank
    private String raisedBy;

    @NotNull
    private LocalDate raisedDate;
}