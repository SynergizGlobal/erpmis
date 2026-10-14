
package com.swr.swrbackend.DTO;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SendMailRequest {

    private List<String> to = new ArrayList<>();

    private List<String> cc = new ArrayList<>();

    private List<String> bcc = new ArrayList<>();

    private String subject;

    private String body;

    private String referenceId;

    private String category;

    private Boolean requiredResponse;

    private LocalDate responseDate;

    private MailPriority priority = MailPriority.NORMAL;

    private List<String> tags = new ArrayList<>();

    /**
     * Documents selected from Document Repository.
     */
    private List<Long> repositoryDocumentIds = new ArrayList<>();

    /**
     * Documents selected using Link Document.
     */
    private List<Long> linkedDocumentIds = new ArrayList<>();
    
    private Long parentMailId;

    private MailAction action = MailAction.NORMAL;
    
    private String correspondenceLetterNo;
}

