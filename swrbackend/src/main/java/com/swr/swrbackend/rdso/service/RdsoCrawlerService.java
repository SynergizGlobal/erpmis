package com.swr.swrbackend.rdso.service;

import java.time.Instant;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.swr.swrbackend.rdso.entity.RdsoCrawlerRun;
import com.swr.swrbackend.rdso.repository.RdsoCrawlerRunRepository;

@Service
public class RdsoCrawlerService {
    private final RdsoCrawlerRunRepository runs;
    public RdsoCrawlerService(RdsoCrawlerRunRepository runs) { this.runs = runs; }

    @Transactional
    public RdsoCrawlerRun queue(String userId, String mode) {
        if (runs.existsByStatusIn(List.of("QUEUED", "RUNNING"))) {
            throw new IllegalStateException("An RDSO crawler run is already active");
        }
        RdsoCrawlerRun run = new RdsoCrawlerRun();
        run.setStatus("QUEUED"); run.setExecutionMode(mode == null ? "MANUAL" : mode);
        run.setInitiatedBy(userId); run.setQueuedAt(Instant.now());
        return runs.save(run);
    }

    @Transactional
    public void execute(RdsoCrawlerRun run) {
        run.setStatus("RUNNING"); run.setStartedAt(Instant.now()); run.setLastHeartbeat(Instant.now()); runs.save(run);
        // Site parsing/download implementation is intentionally isolated here.
        // Replace this block with the RDSO crawler adapter before enabling production scheduling.
        run.setStatus("SUCCEEDED"); run.setFinishedAt(Instant.now()); run.setLastHeartbeat(Instant.now()); runs.save(run);
    }
    public List<RdsoCrawlerRun> recentRuns() { return runs.findTop50ByOrderByQueuedAtDesc(); }
    public RdsoCrawlerRun get(Long id) { return runs.findById(id).orElseThrow(() -> new jakarta.persistence.EntityNotFoundException("Crawler run not found")); }
}
