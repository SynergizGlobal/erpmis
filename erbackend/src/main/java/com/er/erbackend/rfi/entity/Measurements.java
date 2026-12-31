package com.er.erbackend.rfi.entity;

import com.fasterxml.jackson.annotation.JsonBackReference;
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
import lombok.Data;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "measurements")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Measurements {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "measurement_type")
    private String measurementType;

    @Column(name = "length")
    private Double length;

    @Column(name = "breadth")
    private Double breadth;

    @Column(name = "height")
    private Double height;

    @Column(name = "weight")
    private Double weight;

    @Column(name = "units")
    private String units;

    @Column(name = "no_of_items")
    private Integer noOfItems;

    @Column(name = "total_qty")
    private Double totalQty;

    @Column(name = "activity_id_fk")
    private Integer activityIdFk;

    @Column(name = "activity_name")
    private String activityName;
    
    @Column(name = "component")
    private String component;

    @Column(name = "element")
    private String element;
    
    @Column(name = "description", length = 500)   
    private String description;
    
    @Column(name = "bill_item", length = 255)
    private String billItem;
    
    @Column(name = "boq_item_id")
    private Long boqItemId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "rfi_id_fk", referencedColumnName = "id")
    @JsonBackReference
    private RFI rfi;
}