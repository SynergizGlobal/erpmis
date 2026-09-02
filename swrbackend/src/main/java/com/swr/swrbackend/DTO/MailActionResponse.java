package com.swr.swrbackend.DTO;

import java.util.List;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class MailActionResponse {

    private boolean success;

    private String message;

    private Long mailId;

    private String referenceId;

    private List<String> to;

    private List<String> cc;

    private List<String> bcc;
}