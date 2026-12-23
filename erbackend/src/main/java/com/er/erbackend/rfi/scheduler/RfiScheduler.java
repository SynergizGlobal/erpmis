package com.er.erbackend.rfi.scheduler;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import com.er.erbackend.rfi.service.RfiSchedulerService;

@Component
@ConditionalOnProperty(name = "rfi.scheduler.enabled", havingValue = "true", matchIfMissing = true)
public class RfiScheduler {

    private static final Logger log = LoggerFactory.getLogger(RfiScheduler.class);

    private static final String ZONE = "Asia/Kolkata";

    private final RfiSchedulerService service;

    public RfiScheduler(RfiSchedulerService service) {
        this.service = service;
    }

    /** Job 1: every 15 minutes - cancel contractor-pending RFIs past the 24h window. */
    @Scheduled(cron = "0 0/15 * * * *", zone = ZONE)
    public void autoCancelContractorPendingRfis() {
        try {
            service.cancelExpiredContractorPendingRfis();
        } catch (Exception e) {
            log.error("RFI auto-cancel scheduler failed", e);
        }
    }

    /** Job 2: hourly at :00 - 24h engineer reminder (max once per day per RFI). */
    @Scheduled(cron = "0 0 * * * *", zone = ZONE)
    public void engineerReminder24h() {
        try {
            service.send24HourEngineerReminders();
        } catch (Exception e) {
            log.error("RFI 24h reminder scheduler failed", e);
        }
    }

    /** Job 3: hourly at :05 - 72h engineer reminder (max once per day per RFI). */
    @Scheduled(cron = "0 5 * * * *", zone = ZONE)
    public void engineerReminder72h() {
        try {
            service.send72HourEngineerReminders();
        } catch (Exception e) {
            log.error("RFI 72h reminder scheduler failed", e);
        }
    }

    /** Job 4: hourly at :10 - validation pending 24h+ (max once per day per validator). */
    @Scheduled(cron = "0 10 * * * *", zone = ZONE)
    public void pendingValidationReminder() {
        try {
            service.sendPendingValidationReminders();
        } catch (Exception e) {
            log.error("RFI pending validation reminder scheduler failed", e);
        }
    }

    /** Job 5: hourly at :15 - inspected by AE but not closed for 24h+ (max once per day per RFI). */
    @Scheduled(cron = "0 15 * * * *", zone = ZONE)
    public void inspectionNotClosedReminder() {
        try {
            service.sendInspectionNotClosedReminders();
        } catch (Exception e) {
            log.error("RFI inspection-not-closed reminder scheduler failed", e);
        }
    }
}