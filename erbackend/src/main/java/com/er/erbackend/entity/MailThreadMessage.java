package com.er.erbackend.entity;

import java.time.LocalDateTime;

import com.er.erbackend.DTO.MailAction;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "mail_thread_message", schema = "dbo")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class MailThreadMessage {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "mail_id_fk", nullable = false)
    private Long mailId;

    @Column(name = "thread_id", nullable = false)
    private Long threadId;

    @Column(name = "parent_message_id")
    private Long parentMessageId;

    @Column(name = "sender_id_fk", nullable = false, length = 45)
    private String senderId;

    @Column(name = "subject", length = 255)
    private String subject;

    @Column(name = "body", columnDefinition = "NVARCHAR(MAX)")
    private String body;

    @Enumerated(EnumType.STRING)
    @Column(name = "action", length = 20)
    private MailAction action;

    @Column(name = "sent_at")
    private LocalDateTime sentAt;

    @PrePersist
    protected void onCreate() {
        if (sentAt == null) {
            sentAt = LocalDateTime.now();
        }
    }
}