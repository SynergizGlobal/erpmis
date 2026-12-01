package com.er.erbackend.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * One timed entry inside a single Test Obligation - used for the concrete
 * Cube Compressive Strength record, which carries a 1-day, 7-day and 28-day
 * result the contractor feeds in as each one falls due.
 */
@Entity
@Table(name = "test_obligation_stage")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TestObligationStage {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "test_obligation_id", nullable = false)
    private Long testObligationId;

    @Column(name = "stage_label", nullable = false, length = 40)
    private String stageLabel;

    @Column(name = "day_offset", nullable = false)
    private Integer dayOffset;

    @Column(name = "due_date", nullable = false)
    private LocalDate dueDate;

    @Column(name = "test_date")
    private LocalDate testDate;

    @Column(name = "result_value", length = 500)
    private String resultValue;

    @Column(name = "remarks", length = 500)
    private String remarks;

    /** PENDING / SUBMITTED */
    @Column(name = "status", nullable = false, length = 20)
    @Builder.Default
    private String status = "PENDING";

    @Column(name = "submitted_by", length = 100)
    private String submittedBy;

    @Column(name = "submitted_on")
    private LocalDateTime submittedOn;
}
