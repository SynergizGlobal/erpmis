package com.er.erbackend.DTO;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class MailDetailsDTO {

    private Long id;

    private String subject;

    private String body;

    private String senderId;

    private String status;

    private Boolean draft;

    private Boolean starred;

    private Boolean archived;

    private Boolean deleted;

    private LocalDateTime createdAt;

    private LocalDateTime sentAt;

    private String referenceId;

    private String category;

    private Boolean requiredResponse;

    private LocalDate targetResponseDate;

    private String priority;


    // ==========================
    // RECIPIENTS
    // ==========================
    private List<String> toUserIds = new ArrayList<>();
    private List<String> toUserNames = new ArrayList<>();

    private List<String> ccUserIds = new ArrayList<>();
    private List<String> ccUserNames = new ArrayList<>();

    private List<String> bccUserIds = new ArrayList<>();
    private List<String> bccUserNames = new ArrayList<>();
    // Tags
    private List<String> tags = new ArrayList<>();


    // ==========================
    // ATTACHMENTS
    // ==========================

    private List<MailAttachmentDTO> attachments;


    // ==========================
    // REPOSITORY DOCUMENTS
    // ==========================

    private List<MailRepositoryDocumentDTO> repositoryDocuments;


    // ==========================
    // LINKED DOCUMENTS
    // ==========================

    private List<MailLinkedDocumentDTO> linkedDocuments;
    
    private String contractShortName;
    
    private String senderUserId;
    private String senderUserName;
    
    private String senderName;

    private String correspondenceLetterNo;
    private String contractId;
    private String fromContractId;
    private String toContractId;
    private String parentMailId;
    private String threadId;
    private String projectId;

}