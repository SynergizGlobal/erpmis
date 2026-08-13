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
@Table(name = "rdso_subhead")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class RdsoSubhead {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "category_id", nullable = false)
    private RdsoCategory category;

    @Column(nullable = false, length = 500)
    private String name;

    @Column(name = "source_url", nullable = false, unique = true, length = 1000)
    private String sourceUrl;

    @Column(name = "page_hash", length = 64)
    private String pageHash;

    @Column(name = "relative_path", length = 1000)
    private String relativePath;

    @Column(name = "last_checked_at")
    private Instant lastCheckedAt;
}
