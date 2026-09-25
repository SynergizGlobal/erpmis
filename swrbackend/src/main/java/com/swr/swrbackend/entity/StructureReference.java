package com.swr.swrbackend.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.math.BigDecimal;
import java.time.LocalDateTime;


@Entity
@Table(name = "structure_reference")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class StructureReference {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "project_id", nullable = false, length = 40)
    private String projectId;

    @Column(name = "section_id")
    private Long sectionId;

    @Column(name = "contract_id", nullable = false, length = 40)
    private String contractId;

    /** The structure/element name — e.g. "Pile P-101", also used as the PER_STRUCTURE dedup key. */
    @Column(name = "component", nullable = false, length = 150)
    private String component;

    @Column(name = "quantity", precision = 14, scale = 3)
    private BigDecimal quantity;

    /** Natural key from Material Master — same convention as everywhere else in this app. */
    @Column(name = "material_code", length = 40)
    private String materialCode;

    @Column(name = "material_name", length = 150)
    private String materialName;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;
}
