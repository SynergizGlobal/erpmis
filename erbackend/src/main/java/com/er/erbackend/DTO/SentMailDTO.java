package com.er.erbackend.DTO;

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

    private String senderUserId;
    private String senderUserName;


    private List<String> toUserIds;
    private List<String> ccUserIds;
    private List<String> bccUserIds;

    private Boolean attachment;
    
    private Long threadId;

    private Long parentMailId;

    private MailAction mailAction;

    private String senderEmail;
    private String correspondenceLetterNo;
    
    private String projectId;
    
    private String contractId;
    private String fromContractId;
    private String toContractId;
    private String contractShortName;
    
    
    private List<MailThreadMessageDTO> messages;

}