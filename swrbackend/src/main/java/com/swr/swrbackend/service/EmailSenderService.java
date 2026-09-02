package com.swr.swrbackend.service;

import java.time.LocalDate;
import java.util.List;

import org.springframework.web.multipart.MultipartFile;

import com.swr.swrbackend.DTO.Issue;
import com.swr.swrbackend.DTO.Mail;
import com.swr.swrbackend.DTO.MailPriority;
import com.swr.swrbackend.entity.MailAttachment;

public interface EmailSenderService {

    void sendEmail(String toEmail, String subject, String body);

    void sendEmailWithIssueStatusAlert(
            Mail mail,
            Issue iObj,
            String today_date,
            String current_year
    ) throws Exception;

	
	void sendMail(List<String> to, List<String> cc, List<String> bcc, String subject, String body,
			List<MultipartFile> files, List<Long> repositoryDocumentIds, List<Long> linkedDocumentIds, String category,
			Boolean requiredResponse, LocalDate responseDate, MailPriority priority, List<String> tags)
			throws Exception;

	void sendMail(List<String> to, List<String> cc, List<String> bcc, String subject, String body,
			List<MailAttachment> attachments, String category, Boolean requiredResponse, LocalDate responseDate,
			MailPriority priority, List<String> tags) throws Exception;

	
	
}