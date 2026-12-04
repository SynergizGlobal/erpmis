package com.er.erbackend.service;

import lombok.*;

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
