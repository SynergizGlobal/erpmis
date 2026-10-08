package com.swr.swrbackend.rdso.config;

import java.sql.Timestamp;
import java.time.Duration;
import java.time.Instant;
import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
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
 * The check method fires often (default every 2 minutes) but only actually
 * queues a crawl when the most recent <b>system-initiated</b> run (execution
 * mode SCHEDULED - a manual run never counts here, so someone triggering a
 * crawl by hand doesn't reset or otherwise affect this independent clock) is
 * older than {@code rdso.crawler.fixed-delay-ms} (default 3 days), or when no
 * scheduled run has ever happened. Gating on the stored run - rather than an
 * in-memory timer - means a server restart never triggers a duplicate crawl:
 * the very first startup with no scheduled-run history crawls right away, and
 * every restart after that just re-reads the last one and waits out the
 * remainder of the 3-day window.
 *
 * <p>
 * If a run (of any kind, manual or scheduled) is still active at the exact
 * moment a scheduled crawl becomes due, this does not catch up the instant
 * that run finishes, however late that is - it skips this occurrence
 * entirely and waits a fresh {@code fixed-delay-ms} from the moment it
 * noticed the block, recorded durably in {@code rdso_scheduler_state} so a
 * restart doesn't lose the skip and revert to catching up immediately. See
 * {@link #recordSkipIfDueAndBlocked} / {@link #skipUntil}. The one-active-run
 * guarantee itself is no longer just the check in this class plus an
 * in-memory flag - see the {@code ux_rdso_crawler_run_one_active} database
 * constraint referenced in {@link RdsoCrawlerService#queue}, which makes it
 * impossible for two rows to be QUEUED/RUNNING at once regardless of any race
 * in this class.
 */
@Component
@EnableScheduling
public class RdsoScheduler {
    private static final Logger log = LoggerFactory.getLogger(RdsoScheduler.class);

    private final RdsoCrawlerService crawler;
    private final RdsoCrawlerRunRepository runs;
    private final JdbcTemplate jdbc;
    private final boolean enabled;
    private final long intervalMs;

    public RdsoScheduler(RdsoCrawlerService crawler, RdsoCrawlerRunRepository runs, JdbcTemplate jdbc,
            @Value("${rdso.crawler.enabled:false}") boolean enabled,
            @Value("${rdso.crawler.fixed-delay-ms:259200000}") long intervalMs) {
        this.crawler = crawler;
        this.runs = runs;
        this.jdbc = jdbc;
        this.enabled = enabled;
        this.intervalMs = intervalMs;
    }

    @Scheduled(fixedDelayString = "${rdso.crawler.check-interval-ms:3600000}", initialDelayString = "${rdso.crawler.initial-delay-ms:30000}")
    public void scheduledCrawl() {
        if (!enabled)
            return;
        try {
            boolean blocked = runs.existsByStatusIn(List.of("QUEUED", "RUNNING"));
            RdsoCrawlerRun lastScheduled = runs.findTopByExecutionModeOrderByQueuedAtDesc("SCHEDULED").orElse(null);
            boolean due = lastScheduled == null || isDue(lastScheduled);
            if (!due)
                return;
            if (blocked) {
                // Due, but a MANUAL or SCHEDULED run is still active - don't wait for
                // it to free and then fire immediately (which could be hours or days
                // late); skip this occurrence and push the next attempt a full fresh
                // interval out instead.
                recordSkipIfDueAndBlocked();
                return;
            }
            if (isWithinSkipCooldown())
                return;
            log.info("RDSO scheduler: {} - queueing a crawl", lastScheduled == null ? "no previous scheduled run"
                    : "last scheduled run older than " + Duration.ofMillis(intervalMs).toDays() + "d");
            crawler.queue("SYSTEM", "SCHEDULED");
            clearSkip();
        } catch (IllegalStateException alreadyActive) {
            // a run is already queued or in progress - nothing to do
        } catch (Exception e) {
            log.warn("RDSO scheduler check failed: {}", e.toString());
        }
    }

    private boolean isDue(RdsoCrawlerRun lastScheduled) {
        Instant ref = lastScheduled.getQueuedAt() != null ? lastScheduled.getQueuedAt()
                : lastScheduled.getStartedAt() != null ? lastScheduled.getStartedAt() : lastScheduled.getFinishedAt();
        if (ref == null)
            return true;
        // Always the same 3-day interval, regardless of how the last scheduled
        // run ended - FAILED, CANCELLED or SUCCEEDED. There used to be a shorter
        // "retry a FAILED run after 10 minutes" window here, but that (a) only
        // ever raced against the real fix for interruptions - same-run resume
        // on restart, which is the only thing that should bring a run back
        // rather than starting a brand new one - and (b) meant a genuinely
        // resumable run's own interruption could get raced by an entirely
        // separate new SCHEDULED run before it had a chance to resume itself.
        // A cancellation is always the admin explicitly choosing to stop the
        // crawl, so it must never be treated any differently from a clean
        // success here either - both just wait out the normal interval.
        return ref.isBefore(Instant.now().minusMillis(intervalMs));
    }

    /**
     * Records a skip the first time a due-but-blocked tick is seen, and only
     * then - a long-running blocking crawl re-hitting this method on every
     * later tick must not keep pushing the skip further out each time, or the
     * "fresh interval" would never actually arrive while something stays
     * active. Once set, {@link #isWithinSkipCooldown} keeps the scheduler from
     * firing until that point even after the block clears early.
     */
    private void recordSkipIfDueAndBlocked() {
        Instant now = Instant.now();
        Instant current = readSkipUntil();
        if (current != null && current.isAfter(now))
            return;
        Instant skipUntil = now.plusMillis(intervalMs);
        jdbc.update("update rdso_scheduler_state set skip_until = ? where id = 1", Timestamp.from(skipUntil));
        log.info("RDSO scheduler: a crawl was due but a run is still active - skipping this cycle, "
                + "next attempt no earlier than {}", skipUntil);
    }

    private boolean isWithinSkipCooldown() {
        Instant skipUntil = readSkipUntil();
        return skipUntil != null && skipUntil.isAfter(Instant.now());
    }

    private void clearSkip() {
        jdbc.update("update rdso_scheduler_state set skip_until = null where id = 1");
    }

    private Instant readSkipUntil() {
        Timestamp ts = jdbc.queryForObject("select skip_until from rdso_scheduler_state where id = 1",
                Timestamp.class);
        return ts == null ? null : ts.toInstant();
    }
}
