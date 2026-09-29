package com.swr.swrbackend.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/** Evidence attached to an NCR/Observation — issue evidence or corrective-action evidence, image/video/pdf/excel/word. */
@Entity
@Table(name = "ncr_attachment")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class NcrAttachment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "ncr_observation_id", nullable = false)
    private Long ncrObservationId;

    @Column(name = "attachment_stage", nullable = false, length = 30)
    private String attachmentStage;

    @Column(name = "file_name", nullable = false, length = 255)
    private String fileName;

    @Column(name = "file_path", nullable = false, length = 500)
    private String filePath;

    @Column(name = "file_size_kb")
    private Long fileSizeKb;

    @Column(name = "uploaded_by")
    private String uploadedBy;

    @CreationTimestamp
    @Column(name = "uploaded_on", updatable = false)
    private LocalDateTime uploadedOn;



    @Column(name = "latitude", precision = 10, scale = 7)
    private BigDecimal latitude;

    @Column(name = "longitude", precision = 10, scale = 7)
    private BigDecimal longitude;

    @Column(name = "captured_at")
    private LocalDateTime capturedAt;
}