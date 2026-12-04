package com.er.erbackend.DTO;

import java.time.LocalDateTime;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class MailRecipientDTO {

    private Long id;

    private String userId;

    private String emailId;

    private String recipientType;

    private Boolean delivered;

    private Boolean read;

    private LocalDateTime readAt;

    private Boolean acknowledged;

    private LocalDateTime acknowledgedAt;

    private Boolean replied;

    private LocalDateTime repliedAt;
    
    private String correspondenceLetterNo;
}