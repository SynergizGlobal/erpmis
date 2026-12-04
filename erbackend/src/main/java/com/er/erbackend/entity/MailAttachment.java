package com.er.erbackend.entity;

import java.time.LocalDateTime;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "mail_attachment", schema = "dbo")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class MailAttachment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /**
     * Mail to which this attachment belongs.
     */
    @Column(name = "mail_id_fk", nullable = false)
    private Long mailId;

    /**
     * REPOSITORY or LOCAL
     */
    @Column(name = "attachment_type", nullable = false, length = 20)
    private String attachmentType;

    /**
     * Original file name.
     *
     * Example:
     * inspection-report.pdf
     */
    @Column(name = "file_name", length = 500)
    private String fileName;

    /**
     * MIME type.
     *
     * Example:
     * application/pdf
     * application/vnd.openxmlformats-officedocument.wordprocessingml.document
     */
    @Column(name = "file_type", length = 150)
    private String fileType;

    /**
     * File extension.
     *
     * Example:
     * pdf
     * docx
     * xlsx
     */
    @Column(name = "file_extension", length = 20)
    private String fileExtension;

    /**
     * File size in bytes.
     */
    @Column(name = "file_size")
    private Long fileSize;

    /**
     * Physical storage path.
     *
     * Used only for LOCAL attachments.
     */
    @Column(name = "file_path", length = 1000)
    private String filePath;

    /**
     * Actual generated storage file name.
     *
     * Example:
     * 8f5c2a91-1234-4567.pdf
     */
    @Column(name = "storage_file_name", length = 500)
    private String storageFileName;

    /**
     * Document Repository document ID.
     *
     * Used only when attachment_type = REPOSITORY.
     */
    @Column(name = "repository_document_id", length = 100)
    private Long repositoryDocumentId;

    /**
     * Hash of local file.
     *
     * Useful for duplicate detection.
     */
    @Column(name = "file_hash", length = 255)
    private String fileHash;

    @Column(name = "created_at")
    private LocalDateTime createdAt;
    
    @Column(name = "thread_message_id_fk")
    private Long threadMessageId;

    @Column(name = "linked_document_id", length = 100)
    private Long linkedDocumentId;
    @PrePersist
    protected void onCreate() {

        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
    }
}