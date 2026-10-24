package com.swr.swrbackend.DTO;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Data
@AllArgsConstructor
@NoArgsConstructor
@Builder
@Setter
public class MailActionRequest{

	  private List<String> to = new ArrayList<>();

	    private List<String> cc = new ArrayList<>();

	    private List<String> bcc = new ArrayList<>();

	    private String subject;

	    private String body;

	    private Long parentMailId;

	    private MailAction action;

	    private String contractId;
		
		private String fromContractId;
		private String toContractId;
		public String departmentFk;
		
}
