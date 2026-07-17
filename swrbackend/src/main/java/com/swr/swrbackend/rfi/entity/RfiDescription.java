package com.swr.swrbackend.rfi.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Data;

@Entity
@Table(name = "rfi_description")
@Data
public class RfiDescription {


    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    private String activity;
    @Column(name = "rfi_description")
    private String rfiDescription;
    private String enclosures;
    @Column(name = "pmis_calc")
    private String pmisCalc;


}
