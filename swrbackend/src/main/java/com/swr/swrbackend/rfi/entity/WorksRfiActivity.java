package com.swr.swrbackend.rfi.entity;

import java.math.BigDecimal;
import java.time.LocalDate;

import com.fasterxml.jackson.annotation.JsonBackReference;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.ToString;

@Entity
@Table(name = "works_rfi_activities")
@Data
@NoArgsConstructor
@AllArgsConstructor
@ToString(exclude = "rfi")
public class WorksRfiActivity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "rfi_id_fk", referencedColumnName = "id")
    @JsonBackReference
    private RFI rfi;
    private Integer activity;

    private String unit;

    private BigDecimal scope;

    @Column(name = "completed_till_date")
    private BigDecimal completedTillDate;

    @Column(name = "inspection_qty")
    private BigDecimal inspectionQty;
}