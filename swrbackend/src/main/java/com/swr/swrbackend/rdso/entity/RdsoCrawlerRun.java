package com.swr.swrbackend.rdso.entity;

import java.time.Instant;

import com.fasterxml.jackson.annotation.JsonFormat;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

@Entity
@Table(name = "rdso_crawler_run")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class RdsoCrawlerRun {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 30)
    private String status;

    /**
     * Sub-state while status=RUNNING: CATALOG (pass 1), FILES (pass 2 main
     * wave) or RETRY (pass 2 end-of-pass retry rounds). Null once the run
     * reaches a terminal status. Lets the UI show e.g. "RUNNING - crawling
     * files" instead of a bare "RUNNING" that gives no sense of progress.
     */
    @Column(name = "phase", length = 20)
    private String phase;

    @Column(name = "execution_mode", nullable = false, length = 30)
    private String executionMode;

    @Column(name = "initiated_by", length = 100)
    private String initiatedBy;

    @JsonFormat(shape = JsonFormat.Shape.STRING)
    @Column(name = "queued_at")
    private Instant queuedAt;

    @JsonFormat(shape = JsonFormat.Shape.STRING)
    @Column(name = "started_at")
    private Instant startedAt;

    @JsonFormat(shape = JsonFormat.Shape.STRING)
    @Column(name = "finished_at")
    private Instant finishedAt;

    @JsonFormat(shape = JsonFormat.Shape.STRING)
    @Column(name = "last_heartbeat")
    private Instant lastHeartbeat;

    @Column(name = "process_id")
    private Long processId;

    @Column(name = "total_categories")
    private Integer totalCategories = 0;

    @Column(name = "total_subheads")
    private Integer totalSubheads = 0;

    @Column(name = "total_drawings")
    private Integer totalDrawings = 0;

    @Column(name = "total_files")
    private Integer totalFiles = 0;

    @Column(name = "downloaded_files")
    private Integer downloadedFiles = 0;

    @Column(name = "changed_files")
    private Integer changedFiles = 0;

    /** File already had an identical, up-to-date copy on disk - not new, not changed, not a failure. */
    @Column(name = "skipped_files")
    private Integer skippedFiles = 0;

    @Column(name = "failed_files")
    private Integer failedFiles = 0;

    /** Files the RDSO page references but its server has no file for (404 / HTML). Not a crawler error. */
    @Column(name = "missing_files")
    private Integer missingFiles = 0;

    @Column(name = "error_message", columnDefinition = "text")
    private String errorMessage;

    @Column(name = "log_tail", columnDefinition = "text")
    private String logTail;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private String metadata;
}
