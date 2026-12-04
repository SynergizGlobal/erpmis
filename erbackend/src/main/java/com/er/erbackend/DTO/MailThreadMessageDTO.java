package com.er.erbackend.DTO;

import java.time.LocalDateTime;
import java.util.List;

import lombok.Data;

@Data
public class MailThreadMessageDTO {

    private Long id;
    private Long mailId;
    private Long threadId;
    private Long parentMessageId;

    private String senderId;
    private String senderName;

    private String subject;
    private String body;

    private String action;
    private LocalDateTime sentAt;

    private List<String> toUserIds;
    private List<String> ccUserIds;
    private List<String> bccUserIds;
    
    private List<MailAttachmentDTO> attachments;
}