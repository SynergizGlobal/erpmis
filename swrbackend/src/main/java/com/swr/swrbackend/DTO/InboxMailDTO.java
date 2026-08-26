package com.swr.swrbackend.DTO;

import java.time.LocalDateTime;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.Setter;

@Data
@AllArgsConstructor
@Builder
@Setter
public class InboxMailDTO {

    private Long id;
    private Long mailId;

    private String userId;
    private String recipientType;
    private String emailId;

    private boolean delivered;
    private boolean read;
    private LocalDateTime readAt;

    private boolean acknowledged;
    private LocalDateTime acknowledgedAt;

    private boolean replied;
    private LocalDateTime repliedAt;

    // Mail information
    private String subject;
    private String body;
    private String senderId;

    private LocalDateTime createdAt;
    private LocalDateTime sentAt;

    private boolean starred;
    private boolean draft;
    private boolean archived;
    private boolean deleted;
    private String senderEmail;
}