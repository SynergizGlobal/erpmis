package com.swr.swrbackend.DTO;

import java.time.LocalDateTime;
import java.util.List;

import lombok.Data;

@Data
public class TrashMailDTO {

    private Long id;

    private String subject;

    private String body;

    private String senderId;

    private String senderEmail;

    private String referenceId;

    private String category;

    private Boolean requiredResponse;

    private java.time.LocalDate responseDate;

    private MailPriority priority;

    private LocalDateTime createdAt;

    private LocalDateTime sentAt;

    private Boolean starred;

    private Boolean deleted;

    private String deletedBy;

    private LocalDateTime deletedAt;

    private List<String> to;

    private List<String> cc;

    private List<String> bcc;

    private List<String> tags;

    private List<Long> repositoryDocumentIds;

    private List<Long> linkedDocumentIds;
    
    private Long threadId;

    private Long parentMailId;

    private MailAction mailAction;
    
    
}