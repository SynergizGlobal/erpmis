package com.swr.swrbackend.entity;

import java.time.LocalDateTime;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(
    name = "mail_tag",
    schema = "dbo",
    uniqueConstraints = {
        @UniqueConstraint(
            name = "uk_mail_tag_name",
            columnNames = "tag_name"
        )
    }
)
@Data
@NoArgsConstructor
@AllArgsConstructor
public class MailTag {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(
        name = "tag_name",
        length = 100,
        nullable = false,
        unique = true
    )
    private String tagName;

    @Column(name = "created_at")
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
    }
}