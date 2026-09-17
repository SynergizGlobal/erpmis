package com.swr.swrbackend.DTO;

import lombok.Data;

@Data
public class MailLabelRequest {

    private Long mailId;

    private Long labelId;
}