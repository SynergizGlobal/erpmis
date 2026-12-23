package com.er.erbackend.rfi.entity;

import java.time.LocalDateTime;

import com.fasterxml.jackson.annotation.JsonBackReference;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.ToString;

@Entity
@Data
@AllArgsConstructor
@NoArgsConstructor
@ToString(exclude = "rfiValidation")
@Table(name = "rfi_validation_site_images")
public class ValidationSiteImages {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JsonBackReference
    @JoinColumn(name = "validation_id_fk", nullable = false)
    private RfiValidation rfiValidation;

    @Column(name = "rfi_id_fk", nullable = false)
    private Long rfiId;

    @Column(name = "image_file_name", length = 255)
    private String imageFileName;
    
    @Column(name = "original_file_name", length = 500)
    private String originalFileName;

    @Column(name = "uploaded_by", length = 100)
    private String uploadedBy;

    @Column(name = "uploaded_at")
    private LocalDateTime uploadedAt;
}