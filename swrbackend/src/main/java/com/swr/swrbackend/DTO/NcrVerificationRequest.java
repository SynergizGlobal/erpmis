package com.swr.swrbackend.DTO;

import jakarta.validation.constraints.NotNull;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class NcrVerificationRequest {
    @NotNull
    private Boolean approved;
    private String verificationRemarks;
    @NotNull
    private String verifiedBy;
}
