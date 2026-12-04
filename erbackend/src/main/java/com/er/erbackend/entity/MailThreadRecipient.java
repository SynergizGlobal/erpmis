package com.er.erbackend.entity;

import com.er.erbackend.DTO.RecipientType;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "mail_thread_recipient", schema = "dbo")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class MailThreadRecipient {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "thread_message_id_fk", nullable = false)
    private Long threadMessageId;

    @Column(name = "user_id_fk", nullable = false, length = 45)
    private String userId;

    @Enumerated(EnumType.STRING)
    @Column(name = "recipient_type", nullable = false, length = 10)
    private RecipientType recipientType;
}