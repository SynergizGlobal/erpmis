package com.swr.swrbackend.DTO;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Setter
public class CreateMailRequest {

	private List<String> to = new ArrayList<>();

	private List<String> cc = new ArrayList<>();

	private List<String> bcc = new ArrayList<>();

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

}
