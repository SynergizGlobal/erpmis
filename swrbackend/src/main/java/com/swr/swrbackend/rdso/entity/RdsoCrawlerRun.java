package com.swr.swrbackend.rdso.entity;

import java.time.Instant;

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

    @Column(name = "execution_mode", nullable = false, length = 30)
    private String executionMode;

    @Column(name = "initiated_by", length = 100)
    private String initiatedBy;

    @Column(name = "queued_at")
    private Instant queuedAt;

    @Column(name = "started_at")
    private Instant startedAt;

    @Column(name = "finished_at")
    private Instant finishedAt;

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

    @Column(name = "failed_files")
    private Integer failedFiles = 0;

    @Column(name = "error_message", columnDefinition = "text")
    private String errorMessage;

    @Column(name = "log_tail", columnDefinition = "text")
    private String logTail;

    @Column(columnDefinition = "jsonb")
    private String metadata;
}
