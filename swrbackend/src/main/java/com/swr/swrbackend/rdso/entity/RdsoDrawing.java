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
@Table(name = "rdso_drawing")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class RdsoDrawing {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "subhead_id", nullable = false)
    private RdsoSubhead subhead;

    // Not unique: the real site can legitimately show the same drawing number
    // as the link text for more than one drawing page. source_url below is
    // what actually identifies a drawing row.
    @Column(name = "drawing_key", nullable = false, length = 255)
    private String drawingKey;

    @Column(nullable = false, length = 500)
    private String name;

    @Column(columnDefinition = "text")
    private String description;

    @Column(name = "source_url", nullable = false, unique = true, length = 1000)
    private String sourceUrl;

    @Column(name = "page_hash", length = 64)
    private String pageHash;

    @Column(name = "last_checked_at")
    private Instant lastCheckedAt;
}
