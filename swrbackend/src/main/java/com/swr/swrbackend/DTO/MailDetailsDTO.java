package com.swr.swrbackend.DTO;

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

    private List<String> to = new ArrayList<>();

    private List<String> cc = new ArrayList<>();

    private List<String> bcc = new ArrayList<>();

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

}