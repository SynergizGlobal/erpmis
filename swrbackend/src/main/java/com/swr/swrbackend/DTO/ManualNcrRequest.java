package com.swr.swrbackend.DTO;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.*;

import java.time.LocalDate;


@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ManualNcrRequest {

    @NotBlank
    private String projectId;
    private Long sectionId;

    @NotBlank
    private String contractId;

    @NotBlank
    private String ncrType;

    @NotBlank
    private String severity;

    @NotBlank
    private String description;

    private String applicableRequirement;

    @NotBlank
    private String location;

    private String responsibleContractorId;
    private String correctiveActionRequired;
    private LocalDate targetClosureDate;

    @NotBlank
    private String raisedBy;

    @NotNull
    private LocalDate raisedDate;

    private String raisedFrom;
}