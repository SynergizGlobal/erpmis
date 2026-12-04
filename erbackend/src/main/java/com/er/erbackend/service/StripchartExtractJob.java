package com.er.erbackend.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * Civil Strip Chart - ONCE-A-DAY SNAPSHOT.
 *
 * The strip-chart view (dbo.vw_execution_stripchart_overview) is a ~40s+ live query, so running it
 * on every page open times out. Instead the backend builds a frozen snapshot (a materialized view),
 * refreshes it ONCE A DAY, and the dashboard reads the snapshot DIRECTLY - no heavy query at view time.
 *
 *  - On startup: serve the EXISTING snapshot immediately (always fast); build it only the first time it's empty.
 *  - Every evening (6 PM IST): re-run the query and save a fresh snapshot.
 *  - activeView(): the civil strip chart reads the snapshot when it's ready, else the live view.
 *
 * Safe by design: if the DB user can't create/refresh the snapshot, we stay on the live view (no break).
 * Toggle off with  stripchart.extract.enabled=false .
 */
@Component
public class StripchartExtractJob {

    public static final String SNAPSHOT = "dbo.mv_execution_stripchart_overview";
    public static final String LIVE     = "dbo.vw_execution_stripchart_overview";

    private final JdbcTemplate jdbc;
    private volatile boolean ready = false;

    @Value("${stripchart.extract.enabled:true}")
    private boolean enabled;

    public StripchartExtractJob(JdbcTemplate jdbc) { this.jdbc = jdbc; }

    /** The table the civil strip chart should read right now: the fast daily snapshot, else the live view. */
    public String activeView() { return ready ? SNAPSHOT : LIVE; }

    /**
     * On every (re)start serve the existing snapshot straight away (no rebuild window, so loads are always fast).
     * Only the very first time - when the snapshot has never been populated - do we run the heavy query to fill it.
     */
    @EventListener(ApplicationReadyEvent.class)
    public void onStartup() {
        if (!enabled) return;
        try {
            // WITH NO DATA = an instant empty shell (no heavy query at create time).
            jdbc.execute("CREATE MATERIALIZED VIEW IF NOT EXISTS " + SNAPSHOT + " AS SELECT * FROM " + LIVE + " WITH NO DATA");
            jdbc.execute("CREATE INDEX IF NOT EXISTS idx_mv_sc_proj_type ON " + SNAPSHOT + " (project_id, structure_type)");
            jdbc.execute("CREATE INDEX IF NOT EXISTS idx_mv_sc_proj_struct ON " + SNAPSHOT + " (project_id, structure)");
            // Populate ONLY the first time (when the snapshot has never been filled). On every later (re)start
            // we serve the EXISTING snapshot immediately -> always fast, no rebuild window. The 6 PM job keeps it current.
            Boolean populated = jdbc.queryForObject(
                "SELECT ispopulated FROM pg_matviews WHERE matviewname = 'mv_execution_stripchart_overview'", Boolean.class);
            if (populated == null || !populated) jdbc.execute("REFRESH MATERIALIZED VIEW " + SNAPSHOT);
            ready = true;   // serve the snapshot right away on every (re)start
        } catch (Exception e) {
            ready = false;  // can't create/read it (e.g. no privilege) -> stay on the live view, nothing breaks
        }
    }

    /** Re-run the heavy query and save a fresh snapshot once a day in the evening. */
    @Scheduled(cron = "0 0 18 * * *", zone = "Asia/Kolkata")   // 6:00 PM IST daily
    public void refreshDaily() {
        if (!enabled) return;
        try {
            jdbc.execute("REFRESH MATERIALIZED VIEW " + SNAPSHOT);
            ready = true;
        } catch (Exception e) {
            /* keep serving the last good snapshot */
        }
    }
}
