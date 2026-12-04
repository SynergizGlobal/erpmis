package com.er.erbackend.DTO;

import java.util.ArrayList;
import java.util.List;
import java.time.LocalDate;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
@Builder
public class MailActionRequest {

    @Builder.Default
    private List<String> toUserIds = new ArrayList<>();

    @Builder.Default
    private List<String> ccUserIds = new ArrayList<>();

    @Builder.Default
    private List<String> bccUserIds = new ArrayList<>();

    private String subject;
    private String body;

    private Long parentMailId;
    private MailAction action;

    private String contractId;
    private String fromContractId;
    private String toContractId;

    private String departmentFk;
    private String projectId;

    private String contractShortName;
    private String correspondenceLetterNo;

    private String category;
    private String priority;

    private Boolean requiredResponse;
    private LocalDate targetResponseDate;

    @Builder.Default
    private List<String> tags = new ArrayList<>();

    @Builder.Default
    private List<Long> repositoryDocumentIds = new ArrayList<>();

    @Builder.Default
    private List<Long> linkedDocumentIds = new ArrayList<>();
}