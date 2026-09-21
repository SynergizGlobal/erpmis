package com.swr.swrbackend.DTO;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CorrectiveActionRequest {
    @NotBlank
    private String correctiveAction;
    private String evidencePath;
    @NotNull
    private String submittedBy;
}
