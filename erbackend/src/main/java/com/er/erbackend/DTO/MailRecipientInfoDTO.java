package com.er.erbackend.DTO;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MailRecipientInfoDTO {

    private String userId;

    private String userName;

    private String recipientType;
}
