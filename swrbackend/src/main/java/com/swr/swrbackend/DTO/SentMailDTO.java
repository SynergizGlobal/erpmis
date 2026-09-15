package com.swr.swrbackend.DTO;

import java.util.List;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SentMailDTO {

    private Long id;

    private String subject;

    private String body;

    private String referenceId;

    private String category;

    private Boolean requiredResponse;

    private String targetResponseDate;

    private MailPriority priority;

    private String status;

    private String createdAt;

    private String sentAt;

    private List<String> to;

    private List<String> cc;

    private List<String> bcc;

    private Boolean attachment;
    
    private Long threadId;

    private Long parentMailId;

    private MailAction mailAction;

    private String senderEmail;
}