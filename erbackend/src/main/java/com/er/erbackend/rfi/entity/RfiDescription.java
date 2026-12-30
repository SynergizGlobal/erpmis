package com.er.erbackend.rfi.entity;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import com.er.erbackend.rfi.constants.RfiCategory;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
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

    @Column(name = "enclosure_id_fks")
    private String enclosures;
    
    @Column(name = "material_id_fk")
    private String material;

    @Column(name = "pmis_calc")
    private String pmisCalc;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(name = "rfi_category")
    private RfiCategory rfiCategory;
}