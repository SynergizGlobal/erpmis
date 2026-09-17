package com.swr.swrbackend.DTO;

import java.time.LocalDateTime;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class LabelMailDTO {

    private Long id;

    private String senderId;

    private String senderEmail;

    private String subject;

    private String body;

    private String referenceId;

    private String category;

    private String priority;

    private Boolean requiredResponse;

    private LocalDateTime responseDate;

    private LocalDateTime createdAt;

    private LocalDateTime sentAt;

    private Boolean unread;

    private Boolean starred;

    private Boolean attachment;

    private String threadId;

    private Long parentMailId;

    private String status;  

    private Boolean acknowledged;

    private Boolean replied;

    private String recipientType;

    private String emailId;

    private String userId;

    private Object to;

    private Object cc;

    private Object bcc;
}