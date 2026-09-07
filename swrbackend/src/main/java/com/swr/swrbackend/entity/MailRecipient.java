package com.swr.swrbackend.entity;

import java.time.LocalDateTime;

import com.swr.swrbackend.DTO.RecipientType;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "mail_recipient", schema = "dbo")
@Data
@AllArgsConstructor
@NoArgsConstructor
public class MailRecipient {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // FK -> mail.id
    @Column(name = "mail_id_fk", nullable = false)
    private Long mailId;

    // FK -> user.user_id
    @Column(name = "user_id_fk", length = 45, nullable = false)
    private String userId;

    @Enumerated(EnumType.STRING)
    @Column(name = "recipient_type", length = 10, nullable = false)
    private RecipientType recipientType;
    
    @Column(name = "email_id", length = 150, nullable = false)
    private String emailId;

    
    @Column(name = "delivered")
    private Boolean delivered = false;

    @Column(name = "read")
    private Boolean read = false;

    @Column(name = "read_at")
    private LocalDateTime readAt;

    @Column(name = "acknowledged")
    private Boolean acknowledged = false;

    @Column(name = "acknowledged_at")
    private LocalDateTime acknowledgedAt;

    @Column(name = "replied")
    private Boolean replied = false;

    @Column(name = "replied_at")
    private LocalDateTime repliedAt;
    
    @Column(name = "starred")
    private Boolean starred = false;
    @Column(name = "deleted")
    private Boolean deleted = false;

    @Column(name = "deleted_at")
    private LocalDateTime deletedAt;
}