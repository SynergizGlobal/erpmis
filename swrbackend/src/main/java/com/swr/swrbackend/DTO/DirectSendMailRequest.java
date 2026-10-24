package com.swr.swrbackend.DTO;

import java.time.LocalDate;
import java.util.List;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DirectSendMailRequest {

	private List<String> to;

	private List<String> cc;

	private List<String> bcc;

	private String subject;

	private String body;

	private String referenceId;

	private String category;

	private Boolean requiredResponse;

	private LocalDate targetResponseDate;

	private MailPriority priority;

	private List<String> tags;

	/*
	 * Repository document IDs
	 */
	private List<Long> repositoryDocumentIds;
	private List<Long> linkedDocumentIds;

	private String correspondenceLetterNo;

	private Long parentMailId;
	private Long threadId;

	private String contractId;

	private String fromContractId;
	private String toContractId;

	private String contractShortName;
	private String contractName;
	private String departmentFk;

}