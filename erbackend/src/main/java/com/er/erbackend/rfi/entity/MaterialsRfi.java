package com.er.erbackend.rfi.entity;

import java.math.BigDecimal;

import com.fasterxml.jackson.annotation.JsonBackReference;
import com.er.erbackend.rfi.entity.RFI;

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
@Table(name = "materials_rfi")
@Data
@NoArgsConstructor
@AllArgsConstructor
@ToString(exclude = "rfi")
public class MaterialsRfi {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "material_code", length = 40)
    private String materialCode;

    @Column(name = "material_name", length = 40)
    private String materialName;

    @Column(name = "inspection_quantity")
    private BigDecimal inspectionQuantity;

    @ManyToOne
    @JoinColumn(name = "rfi_id_fk", referencedColumnName = "id")
    @JsonBackReference
    private RFI rfi;
}