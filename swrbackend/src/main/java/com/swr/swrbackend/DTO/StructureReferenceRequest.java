package com.swr.swrbackend.DTO;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.*;

import java.math.BigDecimal;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class StructureReferenceRequest {

    @NotBlank
    private String projectId;
    private Long sectionId;

    @NotBlank
    private String contractId;

    @NotBlank
    private String component;

    private BigDecimal quantity;

    @NotNull
    private String materialCode;
    private String materialName;
}
