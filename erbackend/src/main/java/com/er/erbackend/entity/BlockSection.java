package com.er.erbackend.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;


@Entity
@Table(name = "block_section")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BlockSection {

    @Id
    private Long id;

    @Column(name = "project_id_fk", length = 40)
    private String projectIdFk;

    @Column(name = "section", length = 200)
    private String section;

    @Column(name = "from_chainage")
    private Long fromChainage;

    @Column(name = "to_chainage")
    private Long toChainage;

    @Column(name = "commissioning_date")
    private LocalDate commissioningDate;
}
