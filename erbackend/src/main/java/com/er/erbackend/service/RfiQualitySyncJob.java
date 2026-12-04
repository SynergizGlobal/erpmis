package com.er.erbackend.service;

import lombok.RequiredArgsConstructor;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;


@Component
@RequiredArgsConstructor
public class RfiQualitySyncJob {

    private final TestGenerationEngineService engine;

    @Scheduled(fixedDelay = 600_000L, initialDelay = 60_000L)
    public void sync() {
        try {
            int made = engine.generateForPendingRfis();
            if (made > 0) {
                System.out.println("RFI quality sync: created " + made + " quality record(s).");
            }
        } catch (Exception ex) {
            System.err.println("RFI quality sync failed: " + ex.getMessage());
        }
    }
}
