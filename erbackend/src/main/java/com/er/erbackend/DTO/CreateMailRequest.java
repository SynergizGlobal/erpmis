
package com.er.erbackend.DTO;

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
public class CreateMailRequest {

    private List<String> toUserIds = new ArrayList<>();
    private List<String> ccUserIds = new ArrayList<>();
    private List<String> bccUserIds = new ArrayList<>();

    private String subject;
    private String body;
    private String referenceId;
    private String category;

    private Boolean requiredResponse;
    private LocalDate targetResponseDate;
    private MailPriority priority = MailPriority.NORMAL;
    private List<String> tags = new ArrayList<>();

    private List<Long> repositoryDocumentIds = new ArrayList<>();
    private List<Long> linkedDocumentIds = new ArrayList<>();

    private String correspondenceLetterNo;
    private String contractId;
    private String fromContractId;
    private String toContractId;
    private String contractShortName;
    private String parentMailId;
    private String threadId;
    private String projectId;
    
}
