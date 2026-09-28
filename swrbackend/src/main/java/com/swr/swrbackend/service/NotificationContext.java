package com.swr.swrbackend.service;

import lombok.*;

/** Shared context so notification emails can show real Test/Material/Project/Contract details, not just the bare code. */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class NotificationContext {
    private String testName;
    private String materialName;
    private String projectId;
    private String contractId;
    private String batchLotNo;
}
