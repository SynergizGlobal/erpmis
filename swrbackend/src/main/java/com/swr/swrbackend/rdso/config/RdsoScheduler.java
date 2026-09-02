package com.swr.swrbackend.rdso.config;

import java.time.Duration;
import java.time.Instant;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import com.swr.swrbackend.rdso.entity.RdsoCrawlerRun;
import com.swr.swrbackend.rdso.repository.RdsoCrawlerRunRepository;
import com.swr.swrbackend.rdso.service.RdsoCrawlerService;

/**
 * Drives the RDSO crawler on a fixed cadence instead of a manual click.
 *
 * <p>
 * The check method fires often (default hourly) but only actually queues a
 * crawl when the newest run in the database is older than
 * {@code rdso.crawler.fixed-delay-ms} (default 3 days), or when no run has ever
 * happened. Gating on the stored run - rather than an in-memory timer - means a
 * server restart never triggers a duplicate crawl: the very first startup with
 * an empty history crawls right away, and every restart after that just re-reads
 * the last run and waits out the remainder of the 3-day window.
 */
@Component
@EnableScheduling
public class RdsoScheduler {
    private static final Logger log = LoggerFactory.getLogger(RdsoScheduler.class);

    private final RdsoCrawlerService crawler;
    private final RdsoCrawlerRunRepository runs;
    private final boolean enabled;
    private final long intervalMs;
    private final long retryMs;

    public RdsoScheduler(RdsoCrawlerService crawler, RdsoCrawlerRunRepository runs,
            @Value("${rdso.crawler.enabled:false}") boolean enabled,
            @Value("${rdso.crawler.fixed-delay-ms:259200000}") long intervalMs,
            @Value("${rdso.crawler.retry-delay-ms:21600000}") long retryMs) {
        this.crawler = crawler;
        this.runs = runs;
        this.enabled = enabled;
        this.intervalMs = intervalMs;
        this.retryMs = retryMs;
    }

    @Scheduled(fixedDelayString = "${rdso.crawler.check-interval-ms:3600000}", initialDelayString = "${rdso.crawler.initial-delay-ms:30000}")
    public void scheduledCrawl() {
        if (!enabled)
            return;
        try {
            RdsoCrawlerRun last = runs.findTopByOrderByQueuedAtDesc().orElse(null);
            if (last != null && !isDue(last))
                return;
            log.info("RDSO scheduler: {} - queueing a crawl",
                    last == null ? "no previous run" : "last run older than " + Duration.ofMillis(intervalMs).toDays() + "d");
            crawler.queue("SYSTEM", "SCHEDULED");
        } catch (IllegalStateException alreadyActive) {
            // a run is already queued or in progress - nothing to do
        } catch (Exception e) {
            log.warn("RDSO scheduler check failed: {}", e.toString());
        }
    }

    private boolean isDue(RdsoCrawlerRun last) {
        Instant ref = last.getQueuedAt() != null ? last.getQueuedAt()
                : last.getStartedAt() != null ? last.getStartedAt() : last.getFinishedAt();
        if (ref == null)
            return true;
        // A failed run is retried on the shorter retry window; a good run waits
        // the full 3-day interval before the next scheduled crawl.
        long wait = "FAILED".equalsIgnoreCase(last.getStatus()) ? retryMs : intervalMs;
        return ref.isBefore(Instant.now().minusMillis(wait));
    }
}
