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

    // Set by pass 1 (catalog walk) whenever this drawing is (re)discovered -
    // not touched by pass 2, and a resumed run skips pass 1 entirely, so this
    // is always "before runStart" was pointless to check here; see
    // lastFileCheckAt below for pass 2's own, separate bookkeeping.
    @Column(name = "last_checked_at")
    private Instant lastCheckedAt;

    // Set by pass 2 (downloadDrawingFiles) every time this drawing's file(s)
    // are actually attempted, regardless of outcome (downloaded, changed,
    // missing on RDSO, or permanently failed) - not just on a successful
    // download. Used to let a resumed run skip a drawing it already finished
    // checking this run, even when that check found no file to save (so
    // there's no RdsoFile row to look at instead).
    @Column(name = "last_file_check_at")
    private Instant lastFileCheckAt;

    // True from the moment pass 2 first fails to download this drawing's
    // file(s) transiently until it either succeeds, turns out to be missing
    // on RDSO, or exhausts the last permitted retry round - durable so a
    // restart can tell "still needs another attempt" apart from "already
    // fully resolved" without an in-memory retry queue that would otherwise
    // be lost the moment the JVM dies. Deliberately not scoped to a specific
    // run: only one crawler run is ever active at a time, and this is always
    // cleared before a drawing's outcome is considered final.
    @Column(name = "retry_pending", nullable = false)
    private boolean retryPending;
}
