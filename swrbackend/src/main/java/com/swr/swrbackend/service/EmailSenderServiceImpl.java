package com.swr.swrbackend.service;

import java.io.StringWriter;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.LocalDate;
import java.util.*;
import javax.net.ssl.SSLContext;
import org.apache.http.client.methods.CloseableHttpResponse;
import org.apache.http.client.methods.HttpPost;
import org.apache.http.conn.ssl.NoopHostnameVerifier;
import org.apache.http.entity.StringEntity;
import org.apache.http.impl.client.CloseableHttpClient;
import org.apache.http.impl.client.HttpClients;
import org.apache.http.util.EntityUtils;
import org.apache.http.ssl.SSLContexts;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;
import org.apache.velocity.Template;
import org.apache.velocity.VelocityContext;
import org.apache.velocity.app.VelocityEngine;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.SerializationFeature;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import com.swr.swrbackend.DTO.Issue;
import com.swr.swrbackend.DTO.Mail;
import com.swr.swrbackend.DTO.MailPriority;
import com.swr.swrbackend.entity.DocumentRepository;
import com.swr.swrbackend.entity.MailAttachment;
import com.swr.swrbackend.repo.DocumentRepositoryRepository;

import jakarta.mail.internet.MimeMessage;

import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service	
public class EmailSenderServiceImpl implements EmailSenderService {

	@Value("${email.api.endpoint}")
	private String endpoint;

	@Value("${email.api.key}")
	private String apiKey;

	@Value("${email.api.sender}")
	private String sender;
	@Autowired
	private JavaMailSender mailSender;
	
	@Autowired
	private DocumentRepositoryRepository documentRepositoryRepository;

	@Override
	public void sendEmail(String toEmail, String subject, String body) {

		log.info("📧 Sending email to: {}", toEmail);
		log.info("📌 Subject: {}", subject);

		try {
			sendMailViaApi(toEmail, null, null, subject, body);
		} catch (Exception e) {
			log.error("❌ Failed to send email to {}", toEmail, e);
		}
	}

	private void sendMailViaApi(String to, String cc, String bcc, String subject, String htmlBody) throws Exception {

		// 🔥 SSL BYPASS (TEMP FIX FOR PKIX ERROR)
		SSLContext sslContext = SSLContexts.custom().loadTrustMaterial(null, (chain, authType) -> true).build();

		try (CloseableHttpClient client = HttpClients.custom().setSSLContext(sslContext)
				.setSSLHostnameVerifier(NoopHostnameVerifier.INSTANCE).build()) {

			HttpPost post = new HttpPost(endpoint);

			post.setHeader("Content-Type", "application/json");
			post.setHeader("X-API-Key", apiKey);
			List<String> toList = new ArrayList<>();

			if (to != null && !to.isBlank()) {

				String[] emails = to.split(",");

				for (String email : emails) {

					if (email != null && !email.trim().isEmpty()) {

						toList.add(email.trim());
					}
				}
			}

			List<String> ccList = new ArrayList<>();

			if (cc != null && !cc.isBlank()) {

				String[] emails = cc.split(",");

				for (String email : emails) {

					if (email != null && !email.trim().isEmpty()) {

						ccList.add(email.trim());
					}
				}
			}

			List<String> bccList = new ArrayList<>();

			if (bcc != null && !bcc.isBlank()) {

				String[] emails = bcc.split(",");

				for (String email : emails) {

					if (email != null && !email.trim().isEmpty()) {

						bccList.add(email.trim());
					}
				}
			}

			Map<String, Object> mailMap = new HashMap<>();
			mailMap.put("sender", sender);
			mailMap.put("to", toList);
			mailMap.put("cc", ccList);
			mailMap.put("bcc", bccList);
			mailMap.put("subject", subject);

			// Clean HTML body
			htmlBody = htmlBody.replace("\u00A0", " ").replaceAll("[\\p{Cntrl}&&[^\r\n\t]]", "");

			mailMap.put("body", htmlBody);
			mailMap.put("attachments", new ArrayList<>());

			ObjectMapper mapper = new ObjectMapper();
			String json = mapper.writeValueAsString(mailMap);

			log.info("➡️ Mail API Payload: {}", json);

			post.setEntity(new StringEntity(json, "UTF-8"));

			try (CloseableHttpResponse response = client.execute(post)) {

				int status = response.getStatusLine().getStatusCode();
				String responseBody = EntityUtils.toString(response.getEntity());

				log.info("✅ MAIL STATUS: {}", status);
				log.info("📩 MAIL RESPONSE: {}", responseBody);

				if (status != 200 && status != 202) {
					throw new RuntimeException("Mail API failed: " + status + " - " + responseBody);
				}
			}
		}
	}

	@Override
	public void sendEmailWithIssueStatusAlert(Mail mail, Issue iObj, String today_date, String current_year)
			throws Exception {

		try {

			VelocityEngine velocityEngine = new VelocityEngine();

			Properties p = new Properties();

			p.setProperty("resource.loader", "class");

			p.setProperty("class.resource.loader.description", "Velocity Classpath Resource Loader");

			p.setProperty("class.resource.loader.class",
					"org.apache.velocity.runtime.resource.loader.ClasspathResourceLoader");

			p.setProperty("runtime.log.logsystem.class", "org.apache.velocity.runtime.log.NullLogSystem");

			velocityEngine.init(p);

			Template template = velocityEngine.getTemplate("templates/" + mail.getTemplateName());

			VelocityContext velocityContext = new VelocityContext();

			velocityContext.put("alert", iObj);

			velocityContext.put("today_date", today_date);

			velocityContext.put("current_year", current_year);

			StringWriter stringWriter = new StringWriter();

			template.merge(velocityContext, stringWriter);

			String htmlBody = stringWriter.toString();

			// CLEAN HTML
			htmlBody = htmlBody.replace("\u00A0", " ").replaceAll("[\\p{Cntrl}&&[^\r\n\t]]", "");
			sendMailViaApi(mail.getMailTo(), mail.getMailCc(), mail.getMailBcc(), mail.getMailSubject(), htmlBody);

			log.info("✅ Issue status alert mail sent successfully");

		} catch (Exception e) {

			log.error("❌ Failed to send issue status alert mail", e);

			throw new Exception(e);
		}
	}

//	@Override
//	public void sendMail(
//	        List<String> to,
//	        List<String> cc,
//	        List<String> bcc,
//	        String subject,
//	        String body) throws Exception {
//
//	    log.info("========== SWR MAIL API START ==========");
//	    log.info("TO      : {}", to);
//	    log.info("CC      : {}", cc);
//	    log.info("BCC     : {}", bcc);
//	    log.info("SUBJECT : {}", subject);
//
//	    try {
//
//	        // Convert List<String> to comma-separated String
//	        String toString = to != null
//	                ? String.join(",", to)
//	                : null;
//
//	        String ccString = cc != null
//	                ? String.join(",", cc)
//	                : null;
//
//	        String bccString = bcc != null
//	                ? String.join(",", bcc)
//	                : null;
//
//	        // Use existing SynTrack Mail API
//	        sendMailViaApi(
//	                toString,
//	                ccString,
//	                bccString,
//	                subject,
//	                body
//	        );
//
//	        log.info("========== SWR MAIL API SENT SUCCESSFULLY ==========");
//
//	    } catch (Exception e) {
//
//	        log.error("========== SWR MAIL API FAILED ==========");
//	        log.error("Failed to send mail", e);
//
//	        throw e;
//	    }
//	}
	
	
	@Override
	public void sendMail(
	        List<String> to,
	        List<String> cc,
	        List<String> bcc,
	        String subject,
	        String body,
	        List<MultipartFile> files,
	        List<Long> repositoryDocumentIds,
	        List<Long> linkedDocumentIds,
	        String category,
	        Boolean requiredResponse,
	        LocalDate responseDate,
	        MailPriority priority,
	        List<String> tags
	) throws Exception {

	    log.info("==========================================");
	    log.info("START SEND MAIL VIA PYTHON API");
	    log.info("==========================================");
	    log.info("TO       : {}", to);
	    log.info("CC       : {}", cc);
	    log.info("BCC      : {}", bcc);
	    log.info("SUBJECT  : {}", subject);
	    log.info("CATEGORY : {}", category);
	    log.info("REQUIRED RESPONSE : {}", requiredResponse);
	    log.info("RESPONSE DATE : {}", responseDate);
	    log.info("PRIORITY : {}", priority);
	    log.info("LINKED DOCUMENTS: {}",tags);

	    log.info("LOCAL FILES : {}",
	            files != null ? files.size() : 0);

	    log.info("REPOSITORY DOCUMENT IDS : {}",
	            repositoryDocumentIds);

	    log.info("LINKED DOCUMENT IDS : {}",
	            linkedDocumentIds);
	    // =========================================================
	    // VALIDATION
	    // =========================================================

	    if (to == null || to.isEmpty()) {
	        throw new IllegalArgumentException(
	                "At least one TO email address is required."
	        );
	    }

	    if (subject == null || subject.trim().isEmpty()) {
	        throw new IllegalArgumentException(
	                "Subject is required."
	        );
	    }

	    // =========================================================
	    // CLEAN BODY
	    // =========================================================

	    String htmlBody = body;

	    if (htmlBody == null) {
	        htmlBody = "";
	    }

	    htmlBody = htmlBody
	            .replace("\u00A0", " ")
	            .replaceAll(
	                    "[\\p{Cntrl}&&[^\r\n\t]]",
	                    ""
	            );
	    
	    StringBuilder metadataHtml = new StringBuilder();

	    metadataHtml.append("<hr>");
	    metadataHtml.append("<div style='font-family:Arial,sans-serif;font-size:14px;'>");

	    if (category != null) {
	        metadataHtml.append("<p><b>Category:</b> ")
	                   .append(category)
	                   .append("</p>");
	    }

	    if (priority != null) {
	        metadataHtml.append("<p><b>Priority:</b> ")
	                   .append(priority)
	                   .append("</p>");
	    }

	    if (requiredResponse != null) {
	        metadataHtml.append("<p><b>Required Response:</b> ")
	                   .append(requiredResponse ? "Yes" : "No")
	                   .append("</p>");
	    }

	    if (requiredResponse != null &&
	            requiredResponse &&
	            responseDate != null) {

	        metadataHtml.append("<p><b>Response Date:</b> ")
	                   .append(responseDate)
	                   .append("</p>");
	    }

	    if (tags != null && !tags.isEmpty()) {

	        metadataHtml.append("<p><b>Tags:</b> ");

	        for (String tag : tags) {
	            metadataHtml.append("<span style='margin-right:8px;'>")
	                       .append(tag)
	                       .append("</span>");
	        }

	        metadataHtml.append("</p>");
	    }

	    metadataHtml.append("</div>");

	    // =========================================================
	    // ATTACHMENT LIST
	    // =========================================================

	    List<Map<String, Object>> attachments =
	            new ArrayList<>();

	    Set<String> attachmentNames =
	            new HashSet<>();

	    // =========================================================
	    // 1. LOCAL FILE ATTACHMENTS
	    // =========================================================

	    if (files != null && !files.isEmpty()) {

	        log.info(
	                "Processing {} local attachment(s)",
	                files.size()
	        );

	        for (MultipartFile file : files) {

	            if (file == null || file.isEmpty()) {
	                continue;
	            }

	            String originalFilename =
	                    file.getOriginalFilename();

	            if (originalFilename == null ||
	                    originalFilename.trim().isEmpty()) {

	                originalFilename = "attachment";
	            }

	            String attachmentName =
	                    originalFilename;

	            // ---------------------------------------------
	            // Avoid duplicate attachment names
	            // ---------------------------------------------

	            int counter = 1;

	            while (attachmentNames.contains(
	                    attachmentName)) {

	                int dotIndex =
	                        originalFilename.lastIndexOf(".");

	                if (dotIndex > 0) {

	                    attachmentName =
	                            originalFilename.substring(
	                                    0,
	                                    dotIndex
	                            )
	                            + "("
	                            + counter
	                            + ")"
	                            + originalFilename.substring(
	                                    dotIndex
	                            );

	                } else {

	                    attachmentName =
	                            originalFilename
	                            + "("
	                            + counter
	                            + ")";
	                }

	                counter++;
	            }

	            attachmentNames.add(attachmentName);

	            byte[] fileBytes =
	                    file.getBytes();

	            // ---------------------------------------------
	            // Create API attachment
	            // ---------------------------------------------

	            Map<String, Object> attachment =
	                    new HashMap<>();

	            attachment.put(
	                    "filename",
	                    attachmentName
	            );

	            attachment.put(
	                    "content_base64",
	                    Base64.getEncoder()
	                            .encodeToString(fileBytes)
	            );

	            attachment.put(
	                    "contentType",
	                    file.getContentType()
	            );

	            attachments.add(attachment);

	            log.info(
	                    "Local attachment added: {} | Size: {} bytes",
	                    attachmentName,
	                    fileBytes.length
	            );
	        }
	    }

	    // =========================================================
	    // 2. REPOSITORY DOCUMENTS
	    // =========================================================

	    if (repositoryDocumentIds != null &&
	            !repositoryDocumentIds.isEmpty()) {

	        log.info(
	                "Processing repository documents: {}",
	                repositoryDocumentIds
	        );

	        for (Long documentId :
	                repositoryDocumentIds) {

	            if (documentId == null) {
	                continue;
	            }

	            // ---------------------------------------------
	            // Find document
	            // ---------------------------------------------

	            DocumentRepository document =
	                    documentRepositoryRepository
	                            .findById(documentId)
	                            .orElse(null);

	            if (document == null) {

	                log.warn(
	                        "Repository document not found. ID: {}",
	                        documentId
	                );

	                continue;
	            }

	            // ---------------------------------------------
	            // Get file path
	            // ---------------------------------------------

	            String filePath =
	                    document.getFilePath();

	            if (filePath == null ||
	                    filePath.trim().isEmpty()) {

	                log.warn(
	                        "File path is empty for repository document ID: {}",
	                        documentId
	                );

	                continue;
	            }

	            Path path =
	                    Paths.get(filePath);

	            // ---------------------------------------------
	            // Check file
	            // ---------------------------------------------

	            if (!Files.exists(path) ||
	                    !Files.isRegularFile(path)) {

	                log.warn(
	                        "Repository file does not exist: {}",
	                        filePath
	                );

	                continue;
	            }

	            // ---------------------------------------------
	            // Attachment name
	            // ---------------------------------------------

	            String attachmentName =
	                    document.getFileName();

	            if (attachmentName == null ||
	                    attachmentName.trim().isEmpty()) {

	                attachmentName =
	                        document.getDocumentName();
	            }

	            if (attachmentName == null ||
	                    attachmentName.trim().isEmpty()) {

	                attachmentName =
	                        path.getFileName().toString();
	            }

	            String originalAttachmentName =
	                    attachmentName;

	            int counter = 1;

	            while (attachmentNames.contains(
	                    attachmentName)) {

	                int dotIndex =
	                        originalAttachmentName.lastIndexOf(".");

	                if (dotIndex > 0) {

	                    attachmentName =
	                            originalAttachmentName.substring(
	                                    0,
	                                    dotIndex
	                            )
	                            + "("
	                            + counter
	                            + ")"
	                            + originalAttachmentName.substring(
	                                    dotIndex
	                            );

	                } else {

	                    attachmentName =
	                            originalAttachmentName
	                            + "("
	                            + counter
	                            + ")";
	                }

	                counter++;
	            }

	            attachmentNames.add(attachmentName);

	            // ---------------------------------------------
	            // Read file
	            // ---------------------------------------------

	            byte[] fileBytes =
	                    Files.readAllBytes(path);

	            // ---------------------------------------------
	            // Create API attachment
	            // ---------------------------------------------

	            Map<String, Object> attachment =
	                    new HashMap<>();

	            attachment.put(
	                    "filename",
	                    attachmentName
	            );

	            attachment.put(
	                    "content_base64",
	                    Base64.getEncoder()
	                            .encodeToString(fileBytes)
	            );

	            String contentType =
	                    Files.probeContentType(path);

	            attachment.put(
	                    "content_type",
	                    contentType != null
	                            ? contentType
	                            : "application/octet-stream"
	            );

	            attachments.add(attachment);

	            log.info(
	                    "Repository attachment added: {} | ID: {} | Size: {} bytes",
	                    attachmentName,
	                    documentId,
	                    fileBytes.length
	            );
	        }
	    }

	    // =========================================================
	    // 3. LINKED DOCUMENTS
	    // =========================================================

	    if (linkedDocumentIds != null &&
	            !linkedDocumentIds.isEmpty()) {

	        log.info(
	                "Processing linked documents: {}",
	                linkedDocumentIds
	        );

	        for (Long documentId :
	                linkedDocumentIds) {

	            if (documentId == null) {
	                continue;
	            }

	            DocumentRepository document =
	                    documentRepositoryRepository
	                            .findById(documentId)
	                            .orElse(null);

	            if (document == null) {

	                log.warn(
	                        "Linked document not found. ID: {}",
	                        documentId
	                );

	                continue;
	            }

	            String filePath =
	                    document.getFilePath();

	            if (filePath == null ||
	                    filePath.trim().isEmpty()) {

	                log.warn(
	                        "Linked document has no file path. ID: {}",
	                        documentId
	                );

	                continue;
	            }

	            Path path =
	                    Paths.get(filePath);

	            if (!Files.exists(path) ||
	                    !Files.isRegularFile(path)) {

	                log.warn(
	                        "Linked document file does not exist: {}",
	                        filePath
	                );

	                continue;
	            }

	            String attachmentName =
	                    document.getFileName();

	            if (attachmentName == null ||
	                    attachmentName.trim().isEmpty()) {

	                attachmentName =
	                        document.getDocumentName();
	            }

	            if (attachmentName == null ||
	                    attachmentName.trim().isEmpty()) {

	                attachmentName =
	                        path.getFileName().toString();
	            }

	            // ---------------------------------------------
	            // Avoid duplicate attachment
	            // ---------------------------------------------

	            if (attachmentNames.contains(
	                    attachmentName)) {

	                log.info(
	                        "Skipping duplicate linked document: {}",
	                        attachmentName
	                );

	                continue;
	            }

	            attachmentNames.add(attachmentName);

	            byte[] fileBytes =
	                    Files.readAllBytes(path);

	            // ---------------------------------------------
	            // Create API attachment
	            // ---------------------------------------------

	            Map<String, Object> attachment =
	                    new HashMap<>();

	            attachment.put(
	                    "filename",
	                    attachmentName
	            );

	            attachment.put(
	                    "content_base64",
	                    Base64.getEncoder()
	                            .encodeToString(fileBytes)
	            );

	            String contentType =
	                    Files.probeContentType(path);

	            attachment.put(
	                    "content_type",
	                    contentType != null
	                            ? contentType
	                            : "application/octet-stream"
	            );

	            attachments.add(attachment);

	            log.info(
	                    "Linked attachment added: {} | ID: {} | Size: {} bytes",
	                    attachmentName,
	                    documentId,
	                    fileBytes.length
	            );
	        }
	    }

	    // =========================================================
	    // SEND THROUGH PYTHON MAIL API
	    // =========================================================

	    log.info(
	            "Sending mail through Python Mail API..."
	    );

	    sendMailViaApi(
	            to,
	            cc,
	            bcc,
	            subject,
	            htmlBody,
	            attachments,
	            category,
	            requiredResponse,
	            responseDate,
	            priority,
	            tags
	    );

	    log.info("==========================================");
	    log.info("MAIL SENT SUCCESSFULLY VIA PYTHON API");
	    log.info("==========================================");
	}


	private void sendMailViaApi(
	        List<String> to,
	        List<String> cc,
	        List<String> bcc,
	        String subject,
	        String htmlBody,
	        List<Map<String, Object>> attachments,
	        String category,
	        Boolean requiredResponse,
	        LocalDate responseDate,
	        MailPriority priority, 
	        List<String> tags
	) throws Exception {

	    log.info("========== MAIL API START ==========");

	    // =========================================================
	    // VALIDATION
	    // =========================================================

	    if (to == null || to.isEmpty()) {
	        throw new IllegalArgumentException(
	                "At least one TO email address is required"
	        );
	    }

	    if (subject == null || subject.trim().isEmpty()) {
	        throw new IllegalArgumentException(
	                "Subject is required"
	        );
	    }

	    // =========================================================
	    // SSL CONFIGURATION
	    // TEMPORARY SSL BYPASS
	    // =========================================================

	    SSLContext sslContext = SSLContexts.custom()
	            .loadTrustMaterial(null, (chain, authType) -> true)
	            .build();

	    try (CloseableHttpClient client = HttpClients.custom()
	            .setSSLContext(sslContext)
	            .setSSLHostnameVerifier(NoopHostnameVerifier.INSTANCE)
	            .build()) {

	        // =====================================================
	        // CREATE HTTP POST
	        // =====================================================

	        HttpPost post = new HttpPost(endpoint);

	        post.setHeader("Content-Type", "application/json");
	        post.setHeader("X-API-Key", apiKey);

	        // =====================================================
	        // TO
	        // =====================================================

	        List<String> toList = new ArrayList<>();

	        if (to != null) {

	            for (String email : to) {

	                if (email != null && !email.trim().isEmpty()) {

	                    toList.add(email.trim());
	                }
	            }
	        }

	        // =====================================================
	        // CC
	        // =====================================================

	        List<String> ccList = new ArrayList<>();

	        if (cc != null) {

	            for (String email : cc) {

	                if (email != null && !email.trim().isEmpty()) {

	                    ccList.add(email.trim());
	                }
	            }
	        }

	        // =====================================================
	        // BCC
	        // =====================================================

	        List<String> bccList = new ArrayList<>();

	        if (bcc != null) {

	            for (String email : bcc) {

	                if (email != null && !email.trim().isEmpty()) {

	                    bccList.add(email.trim());
	                }
	            }
	        }

	        // =====================================================
	        // CLEAN HTML BODY
	        // =====================================================

	        if (htmlBody == null) {
	            htmlBody = "";
	        }

	        htmlBody = htmlBody
	                .replace("\u00A0", " ")
	                .replaceAll(
	                        "[\\p{Cntrl}&&[^\r\n\t]]",
	                        ""
	                );

	        // =====================================================
	        // MAIL PAYLOAD
	        // =====================================================

	        Map<String, Object> mailMap = new LinkedHashMap<>();

	        mailMap.put("sender", sender);

	        mailMap.put("to", toList);

	        mailMap.put("cc", ccList);

	        mailMap.put("bcc", bccList);

	        mailMap.put("subject", subject);

	        mailMap.put("body", htmlBody);

	        // =====================================================
	        // CATEGORY
	        // =====================================================

	        if (category != null && !category.trim().isEmpty()) {

	            mailMap.put(
	                    "category",
	                    category.trim()
	            );

	        } else {

	            mailMap.put(
	                    "category",
	                    null
	            );
	        }

	        // =====================================================
	        // REQUIRED RESPONSE
	        // =====================================================

	        mailMap.put(
	                "requiredResponse",
	                requiredResponse != null
	                        ? requiredResponse
	                        : false
	        );

	        // =====================================================
	        // RESPONSE DATE
	        // LocalDate will be serialized as:
	        // "2026-08-26"
	        // =====================================================

	        mailMap.put(
	                "responseDate",
	                responseDate
	        );

	        // =====================================================
	        // PRIORITY
	        // =====================================================

	        if (priority != null) {

	            mailMap.put(
	                    "priority",
	                    priority.name()
	            );

	        } else {

	            mailMap.put(
	                    "priority",
	                    MailPriority.NORMAL.name()
	            );
	        }
	        mailMap.put(
	                "tags",
	                tags != null ? tags : new ArrayList<>()
	        );

	        // =====================================================
	        // ATTACHMENTS
	        // =====================================================

	        List<Map<String, Object>> attachmentList =
	                new ArrayList<>();

	        if (attachments != null &&
	                !attachments.isEmpty()) {

	            log.info(
	                    "Preparing {} attachment(s) for Mail API",
	                    attachments.size()
	            );

	            for (Map<String, Object> attachment : attachments) {

	                if (attachment == null) {
	                    continue;
	                }

	                // ---------------------------------------------
	                // Filename
	                // ---------------------------------------------

	                String filename =
	                        attachment.get("filename") != null
	                                ? attachment
	                                        .get("filename")
	                                        .toString()
	                                : "attachment";

	                // ---------------------------------------------
	                // Content Type
	                // ---------------------------------------------

	                String contentType = null;

	                if (attachment.get("content_type") != null) {

	                    contentType =
	                            attachment
	                                    .get("content_type")
	                                    .toString();

	                } else if (attachment.get("contentType") != null) {

	                    contentType =
	                            attachment
	                                    .get("contentType")
	                                    .toString();
	                }

	                if (contentType == null ||
	                        contentType.trim().isEmpty()) {

	                    contentType =
	                            "application/octet-stream";
	                }

	                // ---------------------------------------------
	                // Base64 Content
	                // ---------------------------------------------

	                String contentBase64 =
	                        attachment.get("content_base64") != null
	                                ? attachment
	                                        .get("content_base64")
	                                        .toString()
	                                : "";

	                if (contentBase64.isEmpty()) {

	                    log.warn(
	                            "Skipping attachment because Base64 content is empty: {}",
	                            filename
	                    );

	                    continue;
	                }

	                // ---------------------------------------------
	                // API Attachment
	                // ---------------------------------------------

	                Map<String, Object> apiAttachment =
	                        new LinkedHashMap<>();

	                apiAttachment.put(
	                        "filename",
	                        filename
	                );

	                apiAttachment.put(
	                        "content_type",
	                        contentType
	                );

	                apiAttachment.put(
	                        "content_base64",
	                        contentBase64
	                );

	                attachmentList.add(
	                        apiAttachment
	                );

	                log.info(
	                        "Attachment prepared: {} | Content-Type: {} | Base64 length: {}",
	                        filename,
	                        contentType,
	                        contentBase64.length()
	                );
	            }
	        }

	        mailMap.put(
	                "attachments",
	                attachmentList
	        );

	        // =====================================================
	        // OBJECT MAPPER
	        // IMPORTANT:
	        // Register JavaTimeModule for LocalDate
	        // =====================================================

	        ObjectMapper mapper = new ObjectMapper();

	        mapper.registerModule(
	                new JavaTimeModule()
	        );

	        mapper.disable(
	                SerializationFeature.WRITE_DATES_AS_TIMESTAMPS
	        );

	        // =====================================================
	        // CONVERT PAYLOAD TO JSON
	        // =====================================================

	        String json =
	                mapper.writeValueAsString(mailMap);
	        System.out.println("========== JSON SENT TO MAIL API ==========");
	        System.out.println(json);
	        System.out.println("===========================================q");

	        // =====================================================
	        // LOG PAYLOAD INFORMATION
	        // =====================================================

	        log.info("========== MAIL API PAYLOAD ==========");

	        log.info(
	                "TO              : {}",
	                toList
	        );

	        log.info(
	                "CC              : {}",
	                ccList
	        );

	        log.info(
	                "BCC             : {}",
	                bccList
	        );

	        log.info(
	                "SUBJECT         : {}",
	                subject
	        );

	        log.info(
	                "CATEGORY        : {}",
	                category
	        );

	        log.info(
	                "REQUIRED RESPONSE : {}",
	                requiredResponse
	        );

	        log.info(
	                "RESPONSE DATE   : {}",
	                responseDate
	        );

	        log.info(
	                "PRIORITY        : {}",
	                priority
	        );

	        log.info(
	                "ATTACHMENT COUNT: {}",
	                attachmentList.size()
	        );

	        // Don't log complete JSON because it contains
	        // Base64 attachment data.

	        log.debug(
	                "Mail API JSON payload: {}",
	                json
	        );

	        // =====================================================
	        // SET HTTP REQUEST BODY
	        // =====================================================

	        post.setEntity(
	                new StringEntity(
	                        json,
	                        "UTF-8"
	                )
	        );

	        // =====================================================
	        // SEND REQUEST
	        // =====================================================

	        log.info(
	                "Calling Mail API endpoint: {}",
	                endpoint
	        );

	        try (CloseableHttpResponse response =
	                     client.execute(post)) {

	            // =================================================
	            // RESPONSE STATUS
	            // =================================================

	            int status =
	                    response
	                            .getStatusLine()
	                            .getStatusCode();

	            // =================================================
	            // RESPONSE BODY
	            // =================================================

	            String responseBody =
	                    response.getEntity() != null
	                            ? EntityUtils.toString(
	                                    response.getEntity(),
	                                    "UTF-8"
	                            )
	                            : "";

	            // =================================================
	            // LOG RESPONSE
	            // =================================================

	            log.info(
	                    "MAIL API STATUS: {}",
	                    status
	            );

	            log.info(
	                    "MAIL API RESPONSE: {}",
	                    responseBody
	            );

	            // =================================================
	            // VALIDATE RESPONSE
	            // =================================================

	            if (status != 200 &&
	                    status != 202) {

	                throw new RuntimeException(
	                        "Mail API failed: "
	                                + status
	                                + " - "
	                                + responseBody
	                );
	            }

	            log.info(
	                    "========== MAIL API SUCCESS =========="
	            );
	        }
	    }
	}
	@Override
	public void sendMail(
	        List<String> to,
	        List<String> cc,
	        List<String> bcc,
	        String subject,
	        String body,
	        List<MailAttachment> attachments,
	        String category,
	        Boolean requiredResponse,
	        LocalDate responseDate,
	        MailPriority priority,
	        List<String> tags
	) throws Exception {
	    log.info("==========================================");
	    log.info("START SEND MAIL USING SAVED ATTACHMENTS");
	    log.info("==========================================");

	    log.info("TO      : {}", to);
	    log.info("CC      : {}", cc);
	    log.info("BCC     : {}", bcc);
	    log.info("SUBJECT : {}", subject);
	    log.info(
	            "ATTACHMENTS : {}",
	            attachments != null ? attachments.size() : 0
	    );

	    if (to == null || to.isEmpty()) {
	        throw new IllegalArgumentException(
	                "At least one TO email address is required"
	        );
	    }

	    if (subject == null || subject.trim().isEmpty()) {
	        throw new IllegalArgumentException(
	                "Subject is required"
	        );
	    }

	    String htmlBody = body != null ? body : "";

	    htmlBody = htmlBody
	            .replace("\u00A0", " ")
	            .replaceAll(
	                    "[\\p{Cntrl}&&[^\r\n\t]]",
	                    ""
	            );
	    
	    StringBuilder metadataHtml = new StringBuilder();

	    metadataHtml.append("<hr>");
	    metadataHtml.append("<div style='font-family:Arial,sans-serif;font-size:14px;'>");

	    if (category != null) {
	        metadataHtml.append("<p><b>Category:</b> ")
	                   .append(category)
	                   .append("</p>");
	    }

	    if (priority != null) {
	        metadataHtml.append("<p><b>Priority:</b> ")
	                   .append(priority)
	                   .append("</p>");
	    }

	    if (requiredResponse != null) {
	        metadataHtml.append("<p><b>Required Response:</b> ")
	                   .append(requiredResponse ? "Yes" : "No")
	                   .append("</p>");
	    }

	    if (requiredResponse != null &&
	            requiredResponse &&
	            responseDate != null) {

	        metadataHtml.append("<p><b>Response Date:</b> ")
	                   .append(responseDate)
	                   .append("</p>");
	    }

	    if (tags != null && !tags.isEmpty()) {

	        metadataHtml.append("<p><b>Tags:</b> ");

	        for (String tag : tags) {
	            metadataHtml.append("<span style='margin-right:8px;'>")
	                       .append(tag)
	                       .append("</span>");
	        }

	        metadataHtml.append("</p>");
	    }

	    metadataHtml.append("</div>");

	    /*
	     * Convert MailAttachment records into
	     * Mail API attachment format.
	     */
	    List<Map<String, Object>> apiAttachments =
	            new ArrayList<>();

	    if (attachments != null && !attachments.isEmpty()) {

	        for (MailAttachment attachment : attachments) {

	            if (attachment == null) {
	                continue;
	            }

	            String filePath = attachment.getFilePath();

	            if (filePath == null ||
	                    filePath.trim().isEmpty()) {

	                log.warn(
	                        "Attachment file path is empty. Attachment ID: {}",
	                        attachment.getId()
	                );

	                continue;
	            }

	            Path path = Paths.get(filePath);

	            if (!Files.exists(path) ||
	                    !Files.isRegularFile(path)) {

	                log.warn(
	                        "Attachment file does not exist: {}",
	                        filePath
	                );

	                continue;
	            }

	            byte[] fileBytes =
	                    Files.readAllBytes(path);

	            String fileName =
	                    attachment.getFileName();

	            if (fileName == null ||
	                    fileName.trim().isEmpty()) {

	                fileName =
	                        path.getFileName().toString();
	            }

	            String contentType =
	                    attachment.getFileType();

	            if (contentType == null ||
	                    contentType.trim().isEmpty()) {

	                contentType =
	                        Files.probeContentType(path);
	            }

	            if (contentType == null ||
	                    contentType.trim().isEmpty()) {

	                contentType =
	                        "application/octet-stream";
	            }

	            Map<String, Object> apiAttachment =
	                    new HashMap<>();

	            apiAttachment.put(
	                    "filename",
	                    fileName
	            );

	            apiAttachment.put(
	                    "content_type",
	                    contentType
	            );

	            apiAttachment.put(
	                    "content_base64",
	                    Base64.getEncoder()
	                            .encodeToString(fileBytes)
	            );

	            apiAttachments.add(apiAttachment);

	            log.info(
	                    "Attachment added: {} | Size: {} bytes | Type: {}",
	                    fileName,
	                    fileBytes.length,
	                    contentType
	            );
	        }
	    }

	    htmlBody = htmlBody + metadataHtml.toString();
		/*
	     * Call your existing Mail API method.
	     */
	    sendMailViaApi(
	            to,
	            cc,
	            bcc,
	            subject,
	            htmlBody,
	            apiAttachments,
	            category,
	            requiredResponse,
	            responseDate,
	            priority,
	            tags
	            );

	    log.info("==========================================");
	    log.info("MAIL SENT SUCCESSFULLY");
	    log.info("==========================================");
	}

}