package com.swr.swrbackend.DTO;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;

/**
 * A single material line item within a Material Receipt.
 * Batch/Lot No. is captured here so downstream quality tests can be linked
 * to the exact received material.
 */
@Entity
@Table(name = "material_receipt_item")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class MaterialReceiptItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "material_receipt_id", nullable = false)
    private MaterialReceipt materialReceipt;

    @Column(name = "material_id", nullable = false)
    private Long materialId;

    @Column(name = "material_name", nullable = false, length = 150)
    private String materialName;

    @Column(name = "batch_lot_no", nullable = false, length = 60)
    private String batchLotNo;

    @Column(name = "quantity", precision = 14, scale = 3)
    private BigDecimal quantity;

    @Column(name = "unit", length = 20)
    private String unit;

    @Column(name = "size_grade", length = 60)
    private String sizeGrade;

    @Column(name = "source", length = 120)
    private String source;

    /** Accept / Partially Accept / Reject / Return for Correction, per item */
    @Column(name = "item_status", length = 30)
    private String itemStatus;

    @Column(name = "accepted_quantity", precision = 14, scale = 3)
    private BigDecimal acceptedQuantity;

    @Column(name = "remarks", length = 500)
    private String remarks;
}
