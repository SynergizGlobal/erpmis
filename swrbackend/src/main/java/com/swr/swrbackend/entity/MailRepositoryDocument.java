package com.swr.swrbackend.entity;

import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Entity
@Table(
    name = "mail_repository_document",
    schema = "dbo",
    uniqueConstraints = {
        @UniqueConstraint(
            name = "uk_mail_repository_document",
            columnNames = {
                "mail_id",
                "document_id"
            }
        )
    }
)
@Data
@NoArgsConstructor
@AllArgsConstructor
public class MailRepositoryDocument {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(
        name = "mail_id",
        nullable = false
    )
    private Mail mail;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(
        name = "document_id",
        nullable = false
    )
    private DocumentRepository document;
    
    @Column(name = "created_at")
    private LocalDateTime createdAt;
}