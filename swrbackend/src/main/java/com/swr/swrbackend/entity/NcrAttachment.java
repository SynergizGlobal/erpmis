package com.swr.swrbackend.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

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

    /** ISSUE (evidence of the non-conformance) or CORRECTIVE_ACTION (evidence of the fix) */
    @Column(name = "attachment_stage", nullable = false, length = 30)
    private String attachmentStage;

    @Column(name = "file_name", nullable = false, length = 255)
    private String fileName;

    @Column(name = "file_path", nullable = false, length = 500)
    private String filePath;

    @Column(name = "file_size_kb")
    private Long fileSizeKb;

    /** Business user code (e.g. "PMIS_CO_001") — NOT a numeric id, matches every other user-reference field in this app. */
    @Column(name = "uploaded_by")
    private String uploadedBy;

    @CreationTimestamp
    @Column(name = "uploaded_on", updatable = false)
    private LocalDateTime uploadedOn;
}