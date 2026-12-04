package com.er.erbackend.DTO;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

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

    // =========================
    // MAIL INFORMATION
    // =========================

    private String subject;
    private String body;

    private String senderId;
    private String senderName;
    private String senderEmail;

    private LocalDateTime createdAt;
    private LocalDateTime sentAt;

    private boolean starred;
    private boolean draft;
    private boolean archived;
    private boolean deleted;

    // =========================
    // MAIL DETAILS
    // =========================

    private String referenceId;

    private String category;

    private String priority;

    private Boolean requiredResponse;

    private LocalDate targetResponseDate;

    // =========================
    // TAGS
    // =========================

    private List<String> tags;

    // =========================
    // ATTACHMENTS
    // =========================

    private List<MailAttachmentDTO> attachments;

    // =========================
    // DOCUMENTS
    // =========================

    private List<Long> repositoryDocumentIds;

    private List<Long> linkedDocumentIds;
    
    private Long parentMailId;	
    private Long threadId;
    private String correspondenceLetterNo;

    private String projectId;
    private String contractId;
    private String contractShortName;
    private String contractName;
    private List<MailRecipientInfoDTO> recipients;
}