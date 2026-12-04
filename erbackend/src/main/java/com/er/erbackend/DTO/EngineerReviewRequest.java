package com.er.erbackend.DTO;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.*;

import java.time.LocalDate;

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

    @NotBlank
    private String decision;

    private String ncrDescription;
    private String ncrType;
    private String severity;
    private String applicableRequirement;
    private String location;
    private String responsibleContractorId;
    private String correctiveActionRequired;
    private LocalDate targetClosureDate;
}
