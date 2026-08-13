package com.swr.swrbackend.rdso.entity;

import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "rdso_file")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class RdsoFile {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "drawing_id", nullable = false)
    private RdsoDrawing drawing;

    @Column(name = "source_url", nullable = false, length = 1500)
    private String sourceUrl;

    @Column(name = "original_file_name", nullable = false, length = 500)
    private String originalFileName;

    @Column(name = "stored_relative_path", nullable = false, length = 1500)
    private String storedRelativePath;

    @Column(name = "content_type", length = 150)
    private String contentType;

    @Column(name = "file_size")
    private Long fileSize;

    @Column(length = 64)
    private String sha256;

    @Column(length = 500)
    private String etag;

    @Column(name = "last_modified", length = 500)
    private String lastModified;

    @Column(name = "content_length")
    private Long contentLength;

    @Column(name = "is_current", nullable = false)
    private boolean current = true;

    @Column(name = "is_archived", nullable = false)
    private boolean archived = false;

    @Column(name = "downloaded_at")
    private Instant downloadedAt;

    @Column(name = "last_checked_at")
    private Instant lastCheckedAt;
}
