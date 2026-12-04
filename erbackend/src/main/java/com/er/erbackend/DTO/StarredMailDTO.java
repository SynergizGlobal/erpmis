package com.er.erbackend.DTO;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class StarredMailDTO {

    private Long id;

    private String subject;

    private String body;

    private String senderId;

    private String senderEmail;

    private String referenceId;

    private String category;

    private Boolean requiredResponse;

    private LocalDate responseDate;

    private MailPriority priority;

    private LocalDateTime createdAt;

    private LocalDateTime sentAt;

    private Boolean starred;

    private Long parentMailId;

    private MailAction mailAction;

    private List<String> toUserIds;
    private List<String> ccUserIds;
    private List<String> bccUserIds;
    
    private String senderName;


    private List<String> toUserNames;
    private List<String> ccUserNames;
    private List<String> bccUserNames;


    private List<String> tags;

    private List<?> attachments;

    private List<Long> repositoryDocumentIds;

    private List<Long> linkedDocumentIds;
    private Long threadId;
    private String correspondenceLetterNo;

 
}