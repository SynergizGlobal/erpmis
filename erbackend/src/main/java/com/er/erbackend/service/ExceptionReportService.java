package com.er.erbackend.service;

import com.er.erbackend.repo.ExceptionReportRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Service;

import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;

/**
 * Keeps the finished JSON in memory so the page opens instantly.
 * The data is loaded when the backend starts and refreshed every few minutes in the background.
 */
@Service
public class ExceptionReportService {

    private static final Logger log = LoggerFactory.getLogger(ExceptionReportService.class);
    private static final int REFRESH_MINUTES = 5;
    private static final int MAX_CACHED_PROJECTS = 50;

    private final ExceptionReportRepository repository;
    private final Map<String, String> reports = new ConcurrentHashMap<>();
    private volatile Map<Integer, String> details = Map.of();
    private volatile long reportMs, detailsMs, detailsFailedAt;
    private volatile String lastError;

    private final ScheduledExecutorService scheduler = Executors.newSingleThreadScheduledExecutor(r -> {
        Thread t = new Thread(r, "exception-report-refresh");
        t.setDaemon(true);
        return t;
    });

    public ExceptionReportService(ExceptionReportRepository repository) {
        this.repository = repository;
    }

    @EventListener(ApplicationReadyEvent.class)
    public void start() {
        scheduler.scheduleWithFixedDelay(this::refreshQuietly, 0, REFRESH_MINUTES, TimeUnit.MINUTES);
    }

    public String report(String projectId) {
        String r = reports.get(projectId);
        if (r == null) {
            synchronized (this) {
                r = reports.get(projectId);
                if (r == null) {
                    r = reloadReport(projectId);
                }
            }
        }
        return r;
    }

    public Optional<String> structure(int id) {
        if (details.isEmpty()) {
            synchronized (this) {   // waits for a load already in progress
                if (details.isEmpty() && System.currentTimeMillis() - detailsFailedAt > 60_000) {
                    loadDetails();
                }
            }
        }
        Map<Integer, String> d = details;
        if (d.isEmpty()) {
            // popup cache unavailable: read this one structure directly (slow)
            return repository.structure(id);
        }
        return Optional.ofNullable(d.get(id));
    }

    /** Small status document to see what is cached and why something failed. */
    public String status() {
        return "{\"projectsCached\":" + projectsJson()
                + ",\"reportMs\":" + reportMs
                + ",\"popupsCached\":" + details.size()
                + ",\"popupsMs\":" + detailsMs
                + ",\"lastError\":" + (lastError == null ? "null"
                    : "\"" + lastError.replace("\\", " ").replace("\"", "'").replace("\n", " ").replace("\r", " ") + "\"")
                + "}";
    }

    private String projectsJson() {
        StringBuilder sb = new StringBuilder("[");
        for (String k : reports.keySet()) {
            if (sb.length() > 1) {
                sb.append(',');
            }
            sb.append('"').append(k.replace("\"", "'")).append('"');
        }
        return sb.append(']').toString();
    }

    /** Reloads everything from the database now (used by the refresh endpoint and the timer). */
    public synchronized void refresh() {
        for (String projectId : reports.keySet()) {
            reloadReport(projectId);
        }
        loadDetails();
    }

    private String reloadReport(String projectId) {
        long t0 = System.currentTimeMillis();
        String json = repository.report(projectId);
        if (reports.containsKey(projectId) || reports.size() < MAX_CACHED_PROJECTS) {
            reports.put(projectId, json);
        }
        reportMs = System.currentTimeMillis() - t0;
        log.info("Exception report for project {} loaded in {} ms", projectId, reportMs);
        return json;
    }

    private void loadDetails() {
        long t0 = System.currentTimeMillis();
        try {
            this.details = repository.allStructures();
            detailsMs = System.currentTimeMillis() - t0;
            lastError = null;
            log.info("Exception report popups cached: {} structures in {} ms", details.size(), detailsMs);
        } catch (Exception e) {
            detailsFailedAt = System.currentTimeMillis();
            Throwable root = e;
            while (root.getCause() != null) {
                root = root.getCause();
            }
            lastError = "popups: " + root.getMessage();
            log.warn("Popup cache failed (popups will load one by one): {}", root.getMessage());
        }
    }

    private void refreshQuietly() {
        try {
            refresh();
        } catch (Exception e) {
            log.warn("Exception report refresh failed, keeping previous data: {}", e.toString());
        }
    }
}
