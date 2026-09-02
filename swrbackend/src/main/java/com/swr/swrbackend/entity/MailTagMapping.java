package com.swr.swrbackend.entity;

import java.time.LocalDateTime;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(
		name = "mail_tag_mapping",
    schema = "dbo",
    uniqueConstraints = {
        @UniqueConstraint(
            name = "uk_mail_tag_mapping",
            columnNames = {
                "mail_id_fk",
                "tag_id_fk"
            }
        )
    }
)
@Data
@NoArgsConstructor
@AllArgsConstructor
public class MailTagMapping {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "mail_id_fk", nullable = false)
    private Long mailId;

    @Column(name = "tag_id_fk", nullable = false)
    private Long tagId;

    @Column(name = "created_at")
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {

        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
    }
}