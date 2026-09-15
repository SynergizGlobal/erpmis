package com.swr.swrbackend.service;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.security.MessageDigest;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import com.swr.swrbackend.DTO.CreateMailRequest;
import com.swr.swrbackend.DTO.DirectSendMailRequest;
import com.swr.swrbackend.DTO.InboxMailDTO;
import com.swr.swrbackend.DTO.MailAction;
import com.swr.swrbackend.DTO.MailActionRequest;
import com.swr.swrbackend.DTO.MailActionResponse;
import com.swr.swrbackend.DTO.MailAttachmentDTO;
import com.swr.swrbackend.DTO.MailDetailsDTO;
import com.swr.swrbackend.DTO.MailLinkedDocumentDTO;
import com.swr.swrbackend.DTO.MailPriority;
import com.swr.swrbackend.DTO.MailRecipientDTO;
import com.swr.swrbackend.DTO.MailRepositoryDocumentDTO;
import com.swr.swrbackend.DTO.MailStatus;
import com.swr.swrbackend.DTO.RecipientType;
import com.swr.swrbackend.DTO.SendMailRequest;
import com.swr.swrbackend.DTO.SentMailDTO;
import com.swr.swrbackend.DTO.StarredMailDTO;
import com.swr.swrbackend.DTO.TrashMailDTO;
import com.swr.swrbackend.entity.DocumentRepository;
import com.swr.swrbackend.entity.Mail;
import com.swr.swrbackend.entity.MailAttachment;
import com.swr.swrbackend.entity.MailLinkedDocument;
import com.swr.swrbackend.entity.MailRecipient;
import com.swr.swrbackend.entity.MailRepositoryDocument;
import com.swr.swrbackend.entity.MailTag;
import com.swr.swrbackend.entity.MailTagMapping;
import com.swr.swrbackend.entity.User;
import com.swr.swrbackend.repo.DocumentRepositoryRepository;
import com.swr.swrbackend.repo.LoginRepository;
import com.swr.swrbackend.repo.MailAttachmentRepository;
import com.swr.swrbackend.repo.MailLinkedDocumentRepository;
import com.swr.swrbackend.repo.MailRecipientRepository;
import com.swr.swrbackend.repo.MailRepository;
import com.swr.swrbackend.repo.MailRepositoryDocumentRepository;
import com.swr.swrbackend.repo.MailTagMappingRepository;
import com.swr.swrbackend.repo.MailTagRepository;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;

import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.stereotype.Service;

import jakarta.transaction.Transactional;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
@Transactional
public class MailServiceImpl implements MailService {

	@Autowired
	private MailRepository mailRepository;

	@Autowired
	private MailRecipientRepository mailRecipientRepository;

	@Autowired
	private MailAttachmentRepository mailAttachmentRepository;

	@Autowired
	private EmailSenderService emailSenderService;

	@Autowired
	private LoginRepository loginRepository;

	@Autowired
	private MailAttachmentStorageService mailAttachmentStorageService;

	@Autowired
	private MailTagMappingRepository mailTagMappingRepository;

	@Autowired
	private MailTagRepository mailTagRepository;
	@Autowired
	private MailLinkedDocumentRepository mailLinkedDocumentRepository;

	@Autowired
	private MailRepositoryDocumentRepository mailRepositoryDocumentRepository;

	@Autowired
	private DocumentRepositoryRepository documentRepository;
	
	

	@Value("${mail.attachment.max-size:26214400}")
	private long maxAttachmentSize;

	@Value("${mail.attachment.storage-path}")
	private String storagePath;

	private static final boolean ALLOW_OTHER_EXTENSIONS = true;

	// =========================================================
	// SAVE DRAFT
	// =========================================================
	@Override
	@Transactional
	public Mail saveDraft(CreateMailRequest request, List<MultipartFile> files, String userId) throws IOException {

		if (userId == null || userId.trim().isEmpty()) {
			throw new RuntimeException("User session expired");
		}

		if (request == null) {
			throw new RuntimeException("Mail request is required");
		}

		// =====================================================
		// CREATE MAIL
		// =====================================================

		Mail mail = new Mail();

		mail.setSenderId(userId);

		mail.setSubject(request.getSubject());

		mail.setBody(request.getBody());

		mail.setDraft(true);

		mail.setStarred(false);

		mail.setArchived(false);

		mail.setDeleted(false);

		mail.setStatus(MailStatus.DRAFT);

		mail.setReferenceId(request.getReferenceId());

		mail.setCategory(request.getCategory());

		mail.setRequiredResponse(request.getRequiredResponse());

		mail.setTargetResponseDate(request.getTargetResponseDate());

		mail.setPriority(request.getPriority());

		mail.setCreatedAt(LocalDateTime.now());

		// =====================================================
		// SAVE MAIL FIRST
		// =====================================================

		Mail savedMail = mailRepository.save(mail);

		log.info("Draft mail saved. Mail ID: {}", savedMail.getId());

		// =====================================================
		// SAVE RECIPIENTS - TO
		// =====================================================

		saveDraftRecipients(savedMail, request.getTo(), RecipientType.TO);

		// =====================================================
		// SAVE RECIPIENTS - CC
		// =====================================================

		saveDraftRecipients(savedMail, request.getCc(), RecipientType.CC);

		// =====================================================
		// SAVE RECIPIENTS - BCC
		// =====================================================

		saveDraftRecipients(savedMail, request.getBcc(), RecipientType.BCC);

		// =====================================================
		// 4. SAVE TAGS
		// =====================================================

		saveMailTags(savedMail.getId(), request.getTags());

		// =====================================================
		// LOCAL FILE ATTACHMENTS
		// =====================================================

		if (files != null && !files.isEmpty()) {

			for (MultipartFile file : files) {

				if (file != null && !file.isEmpty()) {

					saveMailAttachment(savedMail, file);
				}
			}
		}

		// =====================================================
		// REPOSITORY DOCUMENTS
		// =====================================================

		if (request.getRepositoryDocumentIds() != null) {

			for (Long documentId : request.getRepositoryDocumentIds()) {

				saveRepositoryDocument(savedMail, documentId);
			}
		}

		// =====================================================
		// LINKED DOCUMENTS
		// =====================================================

		if (request.getLinkedDocumentIds() != null) {

			for (Long documentId : request.getLinkedDocumentIds()) {

				saveLinkedDocument(savedMail, documentId);
			}
		}

		return savedMail;
	}

	private void saveDraftRecipients(Mail mail, List<String> recipients, RecipientType recipientType) {

		if (recipients == null || recipients.isEmpty()) {
			return;
		}

		for (String email : recipients) {

			if (email == null || email.trim().isEmpty()) {
				continue;
			}

			String emailId = email.trim();

			MailRecipient recipient = new MailRecipient();

			recipient.setMailId(mail.getId());

			// IMPORTANT
			// Your MailRecipient.userId is NOT the email address.
			// Do not leave it null.
			recipient.setUserId(findUserIdByEmail(emailId));

			recipient.setEmailId(emailId);

			recipient.setRecipientType(recipientType);

			recipient.setDelivered(false);
			recipient.setRead(false);

			mailRecipientRepository.save(recipient);

			log.info("Recipient saved. Mail ID: {}, Type: {}, Email: {}, User ID: {}", mail.getId(), recipientType,
					emailId, recipient.getUserId());
		}
	}

	private String findUserIdByEmail(String emailId) {

		List<User> users = loginRepository.findByEmailId(emailId);

		if (users == null || users.isEmpty()) {
			throw new RuntimeException("User not found for email: " + emailId);
		}

		User user = users.get(0);

		if (user.getUserId() == null || user.getUserId().trim().isEmpty()) {
			throw new RuntimeException("User ID is empty for email: " + emailId);
		}

		return user.getUserId();
	}

	private void saveMailAttachment(Mail mail, MultipartFile file) throws IOException {

		// =====================================================
		// VALIDATE FILE
		// =====================================================

		if (file == null || file.isEmpty()) {
			return;
		}

		// =====================================================
		// ORIGINAL FILE NAME
		// =====================================================

		String originalFileName = file.getOriginalFilename();

		if (originalFileName == null || originalFileName.trim().isEmpty()) {

			originalFileName = "attachment";
		}

		// Remove path information
		originalFileName = Paths.get(originalFileName).getFileName().toString();

		// =====================================================
		// FILE EXTENSION
		// =====================================================

		String extension = "";

		int dotIndex = originalFileName.lastIndexOf(".");

		if (dotIndex > 0 && dotIndex < originalFileName.length() - 1) {

			extension = originalFileName.substring(dotIndex + 1);
		}

		// =====================================================
		// UNIQUE STORAGE FILE NAME
		// =====================================================

		String storageFileName = UUID.randomUUID().toString();

		if (!extension.isEmpty()) {

			storageFileName += "." + extension;
		}

		// =====================================================
		// UPLOAD DIRECTORY
		// =====================================================

		Path uploadDirectory = Paths.get(storagePath).toAbsolutePath().normalize();

		Files.createDirectories(uploadDirectory);

		// =====================================================
		// TARGET PATH
		// =====================================================

		Path targetPath = uploadDirectory.resolve(storageFileName).normalize();

		// Security check
		if (!targetPath.startsWith(uploadDirectory)) {

			throw new IOException("Invalid attachment file path");
		}

		// =====================================================
		// SAVE PHYSICAL FILE
		// =====================================================

		Files.copy(file.getInputStream(), targetPath, StandardCopyOption.REPLACE_EXISTING);

		// =====================================================
		// CREATE DATABASE RECORD
		// =====================================================

		MailAttachment attachment = new MailAttachment();

		// Current entity uses mailId
		attachment.setMailId(mail.getId());

		attachment.setAttachmentType("LOCAL");

		attachment.setFileName(originalFileName);

		// IMPORTANT:
		// Don't allow a very long MIME value
		String contentType = file.getContentType();

		if (contentType != null && contentType.length() > 150) {

			contentType = contentType.substring(0, 150);
		}

		attachment.setFileType(contentType);

		attachment.setFileExtension(extension);

		attachment.setFileSize(file.getSize());

		attachment.setFilePath(targetPath.toString());

		attachment.setStorageFileName(storageFileName);

		attachment.setRepositoryDocumentId(null);

		attachment.setLinkedDocumentId(null);

		attachment.setCreatedAt(LocalDateTime.now());

		// =====================================================
		// SAVE
		// =====================================================

		mailAttachmentRepository.save(attachment);

		log.info("Mail attachment saved. " + "Mail ID: {}, File: {}, Type: {}", mail.getId(), originalFileName,
				contentType);
	}

	private void saveRepositoryDocument(Mail mail, Long documentId) {

		if (documentId == null) {
			return;
		}

		DocumentRepository document = documentRepository.findById(documentId)
				.orElseThrow(() -> new RuntimeException("Repository document not found: " + documentId));

		MailRepositoryDocument link = new MailRepositoryDocument();

		link.setMail(mail);

		link.setDocument(document);

		link.setCreatedAt(LocalDateTime.now());

		mailRepositoryDocumentRepository.save(link);

		log.info("Repository document linked. " + "Mail ID: {}, Document ID: {}", mail.getId(), documentId);
	}

	private void saveLinkedDocument(Mail mail, Long documentId) {

		if (documentId == null) {
			return;
		}

		DocumentRepository document = documentRepository.findById(documentId)
				.orElseThrow(() -> new RuntimeException("Linked document not found: " + documentId));

		MailLinkedDocument link = new MailLinkedDocument();

		link.setMail(mail);

		link.setDocument(document);

		link.setCreatedAt(LocalDateTime.now());

		mailLinkedDocumentRepository.save(link);

		log.info("Linked document saved. " + "Mail ID: {}, Document ID: {}", mail.getId(), documentId);
	}
	
	@Override
	@Transactional
	public Mail sendDraft(
	        Long mailId,
	        CreateMailRequest request,
	        List<MultipartFile> files,
	        String userId
	) throws Exception {

	    // =====================================================
	    // VALIDATION
	    // =====================================================

	    if (userId == null || userId.trim().isEmpty()) {
	        throw new RuntimeException("User ID is required");
	    }

	    if (mailId == null) {
	        throw new RuntimeException("Draft ID is required");
	    }

	    if (request == null) {
	        throw new RuntimeException("Mail request is required");
	    }

	    // =====================================================
	    // FIND EXISTING DRAFT
	    // =====================================================

	    Mail mail = mailRepository.findById(mailId)
	            .orElseThrow(() ->
	                    new RuntimeException(
	                            "Draft not found: " + mailId
	                    )
	            );

	    // =====================================================
	    // SECURITY CHECK
	    // =====================================================

	    if (mail.getSenderId() == null ||
	            !mail.getSenderId().equals(userId)) {

	        throw new RuntimeException(
	                "You are not allowed to send this draft"
	        );
	    }

	    // =====================================================
	    // MAKE SURE IT IS REALLY A DRAFT
	    // =====================================================

	    if (!mail.getDraft()) {
	        throw new RuntimeException(
	                "Mail " + mailId + " is already sent"
	        );
	    }

	    // =====================================================
	    // VALIDATE RECIPIENT
	    // =====================================================

	    if (request.getTo() == null ||
	            request.getTo().isEmpty()) {

	        throw new RuntimeException(
	                "At least one TO recipient is required"
	        );
	    }

	    // =====================================================
	    // VALIDATE SUBJECT
	    // =====================================================

	    if (request.getSubject() == null ||
	            request.getSubject().trim().isEmpty()) {

	        throw new RuntimeException(
	                "Subject is required"
	        );
	    }

	    // =====================================================
	    // VALIDATE BODY
	    // =====================================================

	    if (request.getBody() == null ||
	            request.getBody().trim().isEmpty()) {

	        throw new RuntimeException(
	                "Message body is required"
	        );
	    }

	    // =====================================================
	    // UPDATE THE SAME MAIL ROW
	    // =====================================================

	    mail.setSubject(request.getSubject());
	    mail.setBody(request.getBody());

	    mail.setReferenceId(request.getReferenceId());
	    mail.setCategory(request.getCategory());

	    mail.setRequiredResponse(
	            request.getRequiredResponse()
	    );

	    mail.setTargetResponseDate(
	            request.getTargetResponseDate()
	    );

	    mail.setPriority(
	            request.getPriority()
	    );

	    // =====================================================
	    // CHANGE DRAFT -> SENT
	    // =====================================================

	    mail.setDraft(false);
	    mail.setStatus(MailStatus.SENT);
	    mail.setSentAt(LocalDateTime.now());

	    // Keep original createdAt.
	    // Do NOT do:
	    // mail.setCreatedAt(LocalDateTime.now());

	    // =====================================================
	    // SAVE SAME MAIL
	    // =====================================================

	    Mail savedMail = mailRepository.save(mail);

	    // =====================================================
	    // DELETE OLD DRAFT RECIPIENTS
	    // =====================================================

	    mailRecipientRepository.deleteByMailId(
	            savedMail.getId()
	    );

	    // =====================================================
	    // CREATE TO RECIPIENTS
	    // =====================================================

	    if (request.getTo() != null) {

	        for (String email : request.getTo()) {

	            if (email == null || email.trim().isEmpty()) {
	                continue;
	            }

	            MailRecipient recipient = new MailRecipient();

	            recipient.setMailId(savedMail.getId());
	            recipient.setEmailId(email.trim());
	            recipient.setUserId(userId);
	            recipient.setRecipientType(RecipientType.TO);
	            recipient.setRead(false);
	            recipient.setStarred(false);
	            recipient.setDelivered(false);

	            mailRecipientRepository.save(recipient);
	        }
	    }
	    
	    
	    

	    // =====================================================
	    // CREATE CC RECIPIENTS
	    // =====================================================

	    if (request.getCc() != null) {

	        for (String email : request.getCc()) {

	            if (email == null || email.trim().isEmpty()) {
	                continue;
	            }

	            MailRecipient recipient = new MailRecipient();

	            recipient.setMailId(savedMail.getId());
	            recipient.setEmailId(email.trim());
	            recipient.setRecipientType(RecipientType.CC);
	            recipient.setRead(false);
	            recipient.setStarred(false);
	            recipient.setDelivered(false);

	            mailRecipientRepository.save(recipient);
	        }
	    }

	    // =====================================================
	    // CREATE BCC RECIPIENTS
	    // =====================================================

	    if (request.getBcc() != null) {

	        for (String email : request.getBcc()) {

	            if (email == null || email.trim().isEmpty()) {
	                continue;
	            }

	            MailRecipient recipient = new MailRecipient();

	            recipient.setMailId(savedMail.getId());
	            recipient.setEmailId(email.trim());
	            recipient.setRecipientType(RecipientType.BCC);
	            recipient.setRead(false);
	            recipient.setStarred(false);
	            recipient.setDelivered(false);

	            mailRecipientRepository.save(recipient);
	        }
	    }

	    // =====================================================
	    // TAGS
	    // =====================================================

	    if (request.getTags() != null) {

	        saveMailTags(
	                savedMail.getId(),
	                request.getTags()
	        );
	    }

	 // =====================================================
	 // REPOSITORY DOCUMENTS
	 // =====================================================

	 if (request.getRepositoryDocumentIds() != null
	         && !request.getRepositoryDocumentIds().isEmpty()) {

	     for (Long documentId : request.getRepositoryDocumentIds()) {

	         if (documentId != null) {
	             saveRepositoryDocument(
	                     savedMail,
	                     documentId
	             );
	         }
	     }
	 }


	 // =====================================================
	 // LINKED DOCUMENTS
	 // =====================================================

	 if (request.getLinkedDocumentIds() != null
	         && !request.getLinkedDocumentIds().isEmpty()) {

	     for (Long documentId : request.getLinkedDocumentIds()) {

	         if (documentId != null) {
	             saveLinkedDocument(
	                     savedMail,
	                     documentId
	             );
	         }
	     }
	 }
	    // =====================================================
	    // LOCAL ATTACHMENTS
	    // =====================================================

	    if (files != null && !files.isEmpty()) {

	        for (MultipartFile file : files) {

	            if (file == null || file.isEmpty()) {
	                continue;
	            }

	            // Use the SAME attachment method
	            // you already use inside sendDirectMail()
	            saveLocalAttachment(
	                    savedMail.getId(),
	                    file
	            );
	        }
	    }

	    // =====================================================
	    // SEND EMAIL NOTIFICATION
	    // =====================================================

	    List<String> to =
	            request.getTo() != null
	                    ? request.getTo()
	                    : new ArrayList<>();

	    List<String> cc =
	            request.getCc() != null
	                    ? request.getCc()
	                    : new ArrayList<>();

	    List<String> bcc =
	            request.getBcc() != null
	                    ? request.getBcc()
	                    : new ArrayList<>();

	    try {

	        emailSenderService.sendMail(
	                to,
	                cc,
	                bcc,
	                savedMail.getSubject(),
	                savedMail.getBody(),
	                new ArrayList<>(),
	                savedMail.getCategory(),
	                savedMail.getRequiredResponse(),
	                savedMail.getTargetResponseDate(),
	                savedMail.getPriority(),
	                new ArrayList<>()
	        );

	        // =================================================
	        // MARK RECIPIENTS DELIVERED
	        // =================================================

	        List<MailRecipient> recipients =
	                mailRecipientRepository.findByMailId(
	                        savedMail.getId()
	                );

	        for (MailRecipient recipient : recipients) {
	            recipient.setDelivered(true);
	        }

	        mailRecipientRepository.saveAll(recipients);

	    } catch (Exception e) {

	        e.printStackTrace();

	        // Important:
	        // if notification fails, transaction rolls back.
	        throw new RuntimeException(
	                "Mail notification failed: " +
	                        e.getMessage(),
	                e
	        );
	    }

	    return savedMail;
	}

	@Override
	public Mail updateDraft(Long mailId, CreateMailRequest request, List<MultipartFile> files, String userId)
			throws IOException {

		// =====================================================
		// VALIDATE USER
		// =====================================================

		if (userId == null || userId.trim().isEmpty()) {
			throw new RuntimeException("User session expired");
		}

		// =====================================================
		// VALIDATE REQUEST
		// =====================================================

		if (request == null) {
			throw new RuntimeException("Mail request is required");
		}

		// =====================================================
		// FIND DRAFT
		// =====================================================

		Mail mail = mailRepository.findById(mailId)
				.orElseThrow(() -> new RuntimeException("Draft not found: " + mailId));

		// =====================================================
		// SECURITY CHECK
		// =====================================================

		if (!userId.equals(mail.getSenderId())) {
			throw new RuntimeException("You are not authorized to edit this draft");
		}

		// =====================================================
		// CHECK DRAFT STATUS
		// =====================================================

		if (!Boolean.TRUE.equals(mail.getDraft())) {
			throw new RuntimeException("Mail is no longer a draft");
		}

		// =====================================================
		// UPDATE BASIC MAIL DETAILS
		// =====================================================

		mail.setSubject(request.getSubject());
		mail.setBody(request.getBody());

		if (request.getReferenceId() != null) {
			mail.setReferenceId(request.getReferenceId());
		}

		if (request.getCategory() != null) {
			mail.setCategory(request.getCategory());
		}

		if (request.getPriority() != null) {
			mail.setPriority(request.getPriority());
		}

		mail.setRequiredResponse(request.getRequiredResponse());

		mail.setTargetResponseDate(request.getTargetResponseDate());

		// =====================================================
		// KEEP AS DRAFT
		// =====================================================

		mail.setDraft(true);
		mail.setStatus(MailStatus.DRAFT);

		// Save main mail first
		Mail savedMail = mailRepository.save(mail);

		log.info("Draft updated. Mail ID: {}", savedMail.getId());

		// =====================================================
		// DELETE OLD RECIPIENTS
		// =====================================================

		mailRecipientRepository.deleteByMailId(mailId);

		// =====================================================
		// SAVE TO
		// =====================================================

		saveDraftRecipients(savedMail, request.getTo(), RecipientType.TO);

		// =====================================================
		// SAVE CC
		// =====================================================

		saveDraftRecipients(savedMail, request.getCc(), RecipientType.CC);

		// =====================================================
		// SAVE BCC
		// =====================================================

		saveDraftRecipients(savedMail, request.getBcc(), RecipientType.BCC);

		// =====================================================
		// UPDATE TAGS
		// =====================================================

		mailTagMappingRepository.deleteByMailId(mailId);

		saveMailTags(savedMail.getId(), request.getTags());

		// =====================================================
		// NEW LOCAL ATTACHMENTS
		// =====================================================

		if (files != null && !files.isEmpty()) {

			for (MultipartFile file : files) {

				if (file != null && !file.isEmpty()) {

					saveMailAttachment(savedMail, file);
				}
			}
		}

		// =====================================================
		// REPOSITORY DOCUMENTS
		// =====================================================

		if (request.getRepositoryDocumentIds() != null) {

			// Delete old repository links
			mailRepositoryDocumentRepository.deleteByMailId(mailId);

			for (Long documentId : request.getRepositoryDocumentIds()) {

				saveRepositoryDocument(savedMail, documentId);
			}

		} else {

			mailRepositoryDocumentRepository.deleteByMailId(mailId);
		}

		// =====================================================
		// LINKED DOCUMENTS
		// =====================================================

		if (request.getLinkedDocumentIds() != null) {

			// Delete old linked document links
			mailLinkedDocumentRepository.deleteByMailId(mailId);

			for (Long documentId : request.getLinkedDocumentIds()) {

				saveLinkedDocument(savedMail, documentId);
			}

		} else {

			mailLinkedDocumentRepository.deleteByMailId(mailId);
		}

		// =====================================================
		// LOG FINAL DATA
		// =====================================================

		log.info("Draft update completed. Mail ID: {}", mailId);

		log.info("TO: {}", request.getTo());

		log.info("CC: {}", request.getCc());

		log.info("BCC: {}", request.getBcc());

		log.info("TAGS: {}", request.getTags());

		log.info("REPOSITORY: {}", request.getRepositoryDocumentIds());

		log.info("LINKED: {}", request.getLinkedDocumentIds());

		return savedMail;
	}

	@Override
	public List<Mail> getDrafts(String userId) {

		if (userId == null || userId.trim().isEmpty()) {
			throw new RuntimeException("User session expired");
		}

		return mailRepository.findBySenderIdAndStatusOrderByCreatedAtDesc(userId, MailStatus.DRAFT);
	}
	
	@Override
	public void sendDirectMail(DirectSendMailRequest request, List<MultipartFile> files, String loggedInUserId) {
		if (loggedInUserId == null || loggedInUserId.trim().isEmpty()) {

			throw new RuntimeException("User session expired");
		}

		if (request == null) {

			throw new RuntimeException("Mail request is required");
		}

		if (request.getSubject() == null || request.getSubject().trim().isEmpty()) {

			throw new RuntimeException("Subject is required");
		}

		if (request.getBody() == null || request.getBody().trim().isEmpty()) {

			throw new RuntimeException("Mail body is required");
		}

		if (request.getTo() == null || request.getTo().isEmpty()) {

			throw new RuntimeException("At least one TO email is required");
		}
		Mail mail = new Mail();

		mail.setSubject(request.getSubject().trim());

		mail.setBody(request.getBody());

		mail.setSenderId(loggedInUserId);

		mail.setReferenceId(request.getReferenceId());

		mail.setCategory(request.getCategory());

		mail.setRequiredResponse(request.getRequiredResponse());

		if (request.getTargetResponseDate() != null) {

			mail.setTargetResponseDate(request.getTargetResponseDate());
		}

		mail.setPriority(request.getPriority() != null ? request.getPriority() : MailPriority.NORMAL);

		mail.setDraft(false);
		mail.setDeleted(false);
		mail.setArchived(false);
		mail.setStarred(false);

		mail.setStatus(MailStatus.SENT);

		mail.setCreatedAt(LocalDateTime.now());

		mail.setSentAt(LocalDateTime.now());

		// =====================================================
		// 3. SAVE MAIL
		// =====================================================

		Mail savedMail = mailRepository.save(mail);

		log.info("Mail saved successfully. Mail ID: {}", savedMail.getId());

		// =====================================================
		// 4. SAVE TAGS
		// =====================================================

		saveMailTags(savedMail.getId(), request.getTags());

		// =====================================================
		// 5. SAVE / LINK ATTACHMENTS
		// =====================================================

		try {

			// -------------------------------------------------
			// 5A. DOCUMENT REPOSITORY ATTACHMENTS
			// -------------------------------------------------

			if (request.getRepositoryDocumentIds() != null && !request.getRepositoryDocumentIds().isEmpty()) {

				for (Long documentId : request.getRepositoryDocumentIds()) {

					if (documentId == null) {
						continue;
					}

					linkRepositoryAttachment(savedMail.getId(), documentId);
				}
			}

			// -------------------------------------------------
			// 5B. LINKED DOCUMENTS
			// -------------------------------------------------

			if (request.getLinkedDocumentIds() != null && !request.getLinkedDocumentIds().isEmpty()) {

				for (Long linkedDocumentId : request.getLinkedDocumentIds()) {

					if (linkedDocumentId == null) {
						continue;
					}

					linkDocument(savedMail.getId(), linkedDocumentId);
				}
			}

			// -------------------------------------------------
			// 5C. LOCAL COMPUTER ATTACHMENTS
			// -------------------------------------------------

			if (files != null && !files.isEmpty()) {

				for (MultipartFile file : files) {

					if (file == null || file.isEmpty()) {
						continue;
					}

					saveLocalAttachment(savedMail.getId(), file);
				}
			}

		} catch (Exception e) {

			log.error("Failed to save attachments for Mail ID: {}", savedMail.getId(), e);

			throw new RuntimeException("Failed to save mail attachments", e);
		}

		// =====================================================
		// 6. CREATE RECIPIENTS
		// =====================================================

		List<MailRecipient> recipients = new ArrayList<>();

		// -----------------------------------------------------
		// TO
		// -----------------------------------------------------

		if (request.getTo() != null) {

			for (String email : request.getTo()) {

				if (email != null && !email.trim().isEmpty()) {

					recipients.add(createRecipient(savedMail.getId(), email, RecipientType.TO));
				}
			}
		}

		// -----------------------------------------------------
		// CC
		// -----------------------------------------------------

		if (request.getCc() != null) {

			for (String email : request.getCc()) {

				if (email != null && !email.trim().isEmpty()) {

					recipients.add(createRecipient(savedMail.getId(), email, RecipientType.CC));
				}
			}
		}

		// -----------------------------------------------------
		// BCC
		// -----------------------------------------------------

		if (request.getBcc() != null) {

			for (String email : request.getBcc()) {

				if (email != null && !email.trim().isEmpty()) {

					recipients.add(createRecipient(savedMail.getId(), email, RecipientType.BCC));
				}
			}
		}

		// =====================================================
		// 7. VALIDATE RECIPIENTS
		// =====================================================

		if (recipients.isEmpty()) {

			throw new RuntimeException("At least one recipient is required");
		}

		// =====================================================
		// 8. SAVE RECIPIENTS
		// =====================================================

		mailRecipientRepository.saveAll(recipients);

		log.info("Recipients saved. Mail ID: {}, Count: {}", savedMail.getId(), recipients.size());

		// =====================================================
		// 9. GET ALL SAVED ATTACHMENTS
		// =====================================================

		List<MailAttachment> attachments = mailAttachmentRepository.findByMailIdOrderByIdAsc(savedMail.getId());

		log.info("Attachments found for Mail ID: {}, Count: {}", savedMail.getId(), attachments.size());

		// =====================================================
		// 10. SEND EMAIL
		// =====================================================

		try {
			emailSenderService.sendMail(request.getTo(), request.getCc(), request.getBcc(), request.getSubject(),
					request.getBody(), attachments, request.getCategory(), request.getRequiredResponse(),
					request.getTargetResponseDate(), request.getPriority(), request.getTags()

			);
			// =================================================
			// 11. MARK RECIPIENTS AS DELIVERED
			// =================================================

			for (MailRecipient recipient : recipients) {

				recipient.setDelivered(true);
			}

			mailRecipientRepository.saveAll(recipients);

			log.info("Mail sent successfully. Mail ID: {}", savedMail.getId());

		} catch (Exception e) {

			// =================================================
			// 12. EMAIL FAILED
			// =================================================

			log.error("Email notification failed. Mail ID: {}", savedMail.getId(), e);

			for (MailRecipient recipient : recipients) {

				recipient.setDelivered(false);
			}

			mailRecipientRepository.saveAll(recipients);

			throw new RuntimeException("Mail saved but email notification failed", e);
		}
	}

	// =========================================================
	// LINK REPOSITORY ATTACHMENT
	// =========================================================
	private void linkRepositoryAttachment(Long mailId, Long documentId) {

		if (mailId == null) {
			throw new RuntimeException("Mail ID is required");
		}

		if (documentId == null) {
			throw new RuntimeException("Repository document ID is required");
		}

		MailAttachment attachment = new MailAttachment();

		attachment.setMailId(mailId);

		// Repository attachment
		attachment.setAttachmentType("REPOSITORY");

		// Repository document ID
		attachment.setRepositoryDocumentId(documentId);

		// These are not local files
		attachment.setFileName(null);
		attachment.setFileType(null);
		attachment.setFileExtension(null);
		attachment.setFileSize(null);
		attachment.setFilePath(null);
		attachment.setStorageFileName(null);
		attachment.setFileHash(null);

		attachment.setCreatedAt(LocalDateTime.now());

		mailAttachmentRepository.save(attachment);

		log.info("Repository document linked successfully. Mail ID: {}, Document ID: {}", mailId, documentId);
	}

	// =========================================================
	// LINK DOCUMENT
	// =========================================================
	private void linkDocument(Long mailId, Long linkedDocumentId) {

		if (mailId == null) {
			throw new RuntimeException("Mail ID is required");
		}

		if (linkedDocumentId == null) {
			throw new RuntimeException("Linked document ID is required");
		}

		MailAttachment attachment = new MailAttachment();

		attachment.setMailId(mailId);

		// Linked document
		attachment.setAttachmentType("LINKED_DOCUMENT");

		attachment.setLinkedDocumentId(linkedDocumentId);

		// Not a local file
		attachment.setFileName(null);
		attachment.setFileType(null);
		attachment.setFileExtension(null);
		attachment.setFileSize(null);
		attachment.setFilePath(null);
		attachment.setStorageFileName(null);
		attachment.setFileHash(null);
		attachment.setRepositoryDocumentId(null);

		attachment.setCreatedAt(LocalDateTime.now());

		mailAttachmentRepository.save(attachment);

		log.info("Linked document added successfully. Mail ID: {}, Document ID: {}", mailId, linkedDocumentId);
	}

	// =========================================================
	// SAVE LOCAL COMPUTER ATTACHMENT
	// =========================================================
	private void saveLocalAttachment(Long mailId, MultipartFile file) {

		if (mailId == null) {
			throw new RuntimeException("Mail ID is required");
		}

		// Validate file size, extension, filename, etc.
		validateAttachment(file);

		try {

			String originalFileName = file.getOriginalFilename();

			if (originalFileName == null || originalFileName.trim().isEmpty()) {

				throw new RuntimeException("Attachment filename is missing");
			}

			originalFileName = originalFileName.trim();

			// Remove path information
			originalFileName = originalFileName.replace("\\", "/");

			if (originalFileName.contains("/")) {
				originalFileName = originalFileName.substring(originalFileName.lastIndexOf("/") + 1);
			}

			String extension = getFileExtension(originalFileName);

			String contentType = getSafeContentType(file);

			String fileHash = calculateHash(file);

			// =====================================================
			// STORE FILE
			// =====================================================

			/*
			 * This method should return the actual stored filename/path generated by your
			 * MailAttachmentStorageService.
			 */
			String storageFileName = mailAttachmentStorageService.save(file);

			// =====================================================
			// SAVE ATTACHMENT RECORD
			// =====================================================

			MailAttachment attachment = new MailAttachment();

			attachment.setMailId(mailId);

			// Local computer attachment
			attachment.setAttachmentType("LOCAL");

			attachment.setFileName(originalFileName);
			attachment.setFileType(contentType);
			attachment.setFileExtension(extension);
			attachment.setFileSize(file.getSize());

			attachment.setStorageFileName(storageFileName);

			/*
			 * If your storage service returns only a filename, filePath can be set to the
			 * same value.
			 *
			 * If it returns an object/path separately, use that path here.
			 */
			attachment.setFilePath(storageFileName);

			attachment.setFileHash(fileHash);

			attachment.setRepositoryDocumentId(null);
			attachment.setLinkedDocumentId(null);

			attachment.setCreatedAt(LocalDateTime.now());

			mailAttachmentRepository.save(attachment);

			log.info("Local attachment saved successfully. Mail ID: {}, File: {}", mailId, originalFileName);

		} catch (Exception e) {

			log.error("Failed to save local attachment. Mail ID: {}, File: {}", mailId,
					file != null ? file.getOriginalFilename() : null, e);

			throw new RuntimeException(
					"Failed to save attachment: " + (file != null ? file.getOriginalFilename() : "unknown"), e);
		}
	}

	private void saveMailTags(Long mailId, List<String> tags) {

		if (tags == null || tags.isEmpty()) {
			return;
		}

		for (String tagName : tags) {

			if (tagName == null || tagName.trim().isEmpty()) {
				continue;
			}

			// Clean tag name
			String cleanedTag = tagName.trim();

			// Make sure tag starts with #
			if (!cleanedTag.startsWith("#")) {
				cleanedTag = "#" + cleanedTag;
			}

			// =============================================
			// FIND EXISTING TAG
			// =============================================

			MailTag tag = mailTagRepository.findByTagNameIgnoreCase(cleanedTag).orElse(null);

			// =============================================
			// CREATE TAG IF NOT EXISTS
			// =============================================

			if (tag == null) {

				tag = new MailTag();

				tag.setTagName(cleanedTag);

				tag = mailTagRepository.save(tag);

				log.info("New tag created. Tag ID: {}, Tag Name: {}", tag.getId(), tag.getTagName());
			}

			// =============================================
			// CREATE MAIL-TAG MAPPING
			// =============================================

			boolean mappingExists = mailTagMappingRepository.existsByMailIdAndTagId(mailId, tag.getId());

			if (!mappingExists) {

				MailTagMapping mapping = new MailTagMapping();

				mapping.setMailId(mailId);
				mapping.setTagId(tag.getId());

				mailTagMappingRepository.save(mapping);

				log.info("Mail-tag mapping created. Mail ID: {}, Tag ID: {}", mailId, tag.getId());
			}
		}
	}

	private static final long MAX_ATTACHMENT_SIZE = 25 * 1024 * 1024; // 25 MB

	private static final Set<String> ALLOWED_EXTENSIONS = Set.of("pdf", "doc", "docx", "xls", "xlsx", "ppt", "jpg",
			"jpeg", "png", "dwg", "dgn", "zip", "mp4");

	private void validateAttachment(MultipartFile file) {

		if (file == null || file.isEmpty()) {
			throw new RuntimeException("Attachment file is empty");
		}

		String originalFileName = file.getOriginalFilename();

		if (originalFileName == null || originalFileName.trim().isEmpty()) {

			throw new RuntimeException("Attachment file name is missing");
		}

		originalFileName = originalFileName.trim();

		/*
		 * Prevent path traversal.
		 */
		originalFileName = originalFileName.replace("\\", "/");

		if (originalFileName.contains("/")) {

			originalFileName = originalFileName.substring(originalFileName.lastIndexOf("/") + 1);
		}

		long fileSize = file.getSize();

		if (fileSize <= 0) {

			throw new RuntimeException("Attachment file is empty: " + originalFileName);
		}

		if (fileSize > maxAttachmentSize) {

			long maxMB = maxAttachmentSize / (1024 * 1024);

			throw new RuntimeException(
					"Attachment exceeds maximum allowed size of " + maxMB + " MB: " + originalFileName);
		}

		String extension = getFileExtension(originalFileName);

		if (extension == null) {

			throw new RuntimeException("Attachment must have a valid file extension: " + originalFileName);
		}

		if (!ALLOW_OTHER_EXTENSIONS && !ALLOWED_EXTENSIONS.contains(extension)) {

			throw new RuntimeException("Unsupported attachment format: " + extension + ". Allowed formats are: "
					+ String.join(", ", ALLOWED_EXTENSIONS));
		}
	}
	// =========================================================
	// SEND DRAFT MAIL
	//
	// Request body contains EMAIL ADDRESSES
	// =========================================================

	@Override
	public void sendMail(Long mailId, SendMailRequest request, List<MultipartFile> files, String loggedInUserId) {
		// =====================================================
		// FIND DRAFT
		// =====================================================

		Mail mail = mailRepository.findById(mailId)
				.orElseThrow(() -> new RuntimeException("Mail not found: " + mailId));

		// =====================================================
		// VERIFY SENDER
		// =====================================================

		if (!mail.getSenderId().equals(loggedInUserId)) {

			throw new RuntimeException("You are not authorized to send this mail");
		}

		// =====================================================
		// VERIFY DRAFT
		// =====================================================

		if (!MailStatus.DRAFT.equals(mail.getStatus())) {

			throw new RuntimeException("Only draft mail can be sent");
		}

		// =====================================================
		// VALIDATE TO
		// =====================================================

		if (request.getTo() == null || request.getTo().isEmpty()) {

			throw new RuntimeException("At least one TO recipient is required");
		}

		// =====================================================
		// RECIPIENTS
		// =====================================================

		List<MailRecipient> recipients = new ArrayList<>();

		// -----------------------------------------------------
		// TO
		// -----------------------------------------------------

		if (request.getTo() != null) {

			for (String email : request.getTo()) {

				if (email != null && !email.trim().isEmpty()) {

					recipients.add(createRecipient(mailId, email, RecipientType.TO));
				}
			}
		}

		// -----------------------------------------------------
		// CC
		// -----------------------------------------------------

		if (request.getCc() != null) {

			for (String email : request.getCc()) {

				if (email != null && !email.trim().isEmpty()) {

					recipients.add(createRecipient(mailId, email, RecipientType.CC));
				}
			}
		}

		// -----------------------------------------------------
		// BCC
		// -----------------------------------------------------

		if (request.getBcc() != null) {

			for (String email : request.getBcc()) {

				if (email != null && !email.trim().isEmpty()) {

					recipients.add(createRecipient(mailId, email, RecipientType.BCC));
				}
			}
		}

		// =====================================================
		// VALIDATE
		// =====================================================

		if (recipients.isEmpty()) {

			throw new RuntimeException("At least one recipient is required");
		}

		// =====================================================
		// SAVE RECIPIENTS
		// =====================================================

		mailRecipientRepository.saveAll(recipients);

		// =====================================================
		// UPDATE MAIL
		// =====================================================

		mail.setDraft(false);
		mail.setStatus(MailStatus.SENT);
		mail.setSentAt(LocalDateTime.now());

		mailRepository.save(mail);

		// =====================================================
		// SEND EMAIL THROUGH API
		// =====================================================

		try {
			emailSenderService.sendMail(request.getTo(), request.getCc(), request.getBcc(), request.getSubject(),
					request.getBody(), files, request.getRepositoryDocumentIds(), request.getLinkedDocumentIds(),
					request.getCategory(), request.getRequiredResponse(), request.getResponseDate(),
					request.getPriority(), request.getTags()

			);
			// -------------------------------------------------
			// SUCCESS
			// -------------------------------------------------

			for (MailRecipient recipient : recipients) {

				recipient.setDelivered(true);
			}

			mailRecipientRepository.saveAll(recipients);

			log.info("Draft mail sent successfully. Mail ID: {}", mailId);

		} catch (Exception e) {

			// -------------------------------------------------
			// FAILURE
			// -------------------------------------------------

			log.error("Email API failed for draft Mail ID: {}", mailId, e);

			for (MailRecipient recipient : recipients) {

				recipient.setDelivered(false);
			}

			mailRecipientRepository.saveAll(recipients);

			// Don't throw exception.
			// Mail and recipients remain in DB.

			log.warn("Draft mail remains saved with delivered=false. Mail ID: {}", mailId);
		}
	}

	// =========================================================
	// CREATE RECIPIENT
	//
	// INPUT:
	// email address
	//
	// DATABASE:
	// user_id_fk = user.user_id
	// email_id = user.email_id
	// =========================================================

	private MailRecipient createRecipient(Long mailId, String emailId, RecipientType type) {

		if (emailId == null || emailId.trim().isEmpty()) {
			throw new RuntimeException("Recipient email is required");
		}

		emailId = emailId.trim();

		// Find user using email
		List<User> users = loginRepository.findByEmailId(emailId);

		if (users == null || users.isEmpty()) {
			throw new RuntimeException("No user found with email: " + emailId);
		}

		// Take the first matching user
		User user = users.get(0);

		if (user.getUserId() == null || user.getUserId().trim().isEmpty()) {

			throw new RuntimeException("User ID not found for email: " + emailId);
		}

		MailRecipient recipient = new MailRecipient();

		// Mail ID
		recipient.setMailId(mailId);

		// User ID is stored for inbox/read/acknowledgement
		recipient.setUserId(user.getUserId());

		// Email is stored for notification
		recipient.setEmailId(emailId);

		// TO / CC / BCC
		recipient.setRecipientType(type);

		recipient.setDelivered(false);
		recipient.setRead(false);
		recipient.setAcknowledged(false);
		recipient.setReplied(false);

		return recipient;
	}

	// =========================================================
	// GET SENT MAILS
	//
	// INPUT:
	// logged-in USER ID
	//
	// =========================================================

	@Override
	public String generateReferenceId() {

		int year = LocalDateTime.now().getYear();

		long count = mailRepository.count();

		long nextNumber = count + 1;

		return String.format("#MAIL-%d-%05d", year, nextNumber);
	}

	@Override
	public List<SentMailDTO> getSentMails(String userId) {

		List<Mail> mails = mailRepository.findBySenderIdAndStatusOrderByCreatedAtDesc(userId, MailStatus.SENT);

		return mails.stream().map(mail -> {

			SentMailDTO dto = new SentMailDTO();

			dto.setId(mail.getId());
			

			dto.setSubject(mail.getSubject());

			dto.setBody(mail.getBody());

			dto.setStatus(mail.getStatus() != null ? mail.getStatus().name() : null);

			dto.setReferenceId(mail.getReferenceId());

			dto.setCategory(mail.getCategory());

			dto.setPriority(mail.getPriority());

			dto.setRequiredResponse(mail.getRequiredResponse());
			dto.setThreadId(mail.getThreadId());
			dto.setParentMailId(mail.getParentMailId());
			dto.setMailAction(mail.getMailAction());

			 // =========================================================
				// SENDER EMAIL
				// =========================================================

				String senderEmail = "";

				if (mail.getSenderId() != null &&
						!mail.getSenderId().trim().isEmpty()) {

					senderEmail = loginRepository
							.findByUserId(mail.getSenderId())
							.map(User::getEmailId)
							.orElse("");
				}

				dto.setSenderEmail(senderEmail);

			// =========================================
			// DATE
			// =========================================

			dto.setCreatedAt(mail.getCreatedAt() != null ? mail.getCreatedAt().toString() : null);

			dto.setSentAt(mail.getSentAt() != null ? mail.getSentAt().toString() : null);

			dto.setTargetResponseDate(
					mail.getTargetResponseDate() != null ? mail.getTargetResponseDate().toString() : null);

			// =========================================
			// RECIPIENTS
			// =========================================

			List<String> to = new ArrayList<>();
			List<String> cc = new ArrayList<>();
			List<String> bcc = new ArrayList<>();

			List<MailRecipient> recipients = mailRecipientRepository.findByMailId(mail.getId());

			for (MailRecipient recipient : recipients) {

				if (recipient.getRecipientType() == RecipientType.TO) {

					to.add(recipient.getEmailId());

				} else if (recipient.getRecipientType() == RecipientType.CC) {

					cc.add(recipient.getEmailId());

				} else if (recipient.getRecipientType() == RecipientType.BCC) {

					bcc.add(recipient.getEmailId());
				}
			}

			dto.setTo(to);
			dto.setCc(cc);
			dto.setBcc(bcc);

			// =========================================
			// ATTACHMENT
			// =========================================

			dto.setAttachment(false);

			return dto;

		}).collect(Collectors.toList());
	}

	private String getSafeContentType(MultipartFile file) {

		String contentType = file.getContentType();

		if (contentType == null || contentType.trim().isEmpty()) {
			return "application/octet-stream";
		}

		contentType = contentType.trim();

		/*
		 * Sometimes clients send malformed content-type values. Never allow JSON or
		 * very long values into file_type.
		 */
		if (contentType.startsWith("{") || contentType.startsWith("[") || contentType.length() > 150
				|| contentType.contains("\"attachments\"") || contentType.contains("\"filename\"")) {

			return "application/octet-stream";
		}

		return contentType;
	}

	private String getFileExtension(String fileName) {

		if (fileName == null || fileName.trim().isEmpty()) {
			return null;
		}

		int lastDot = fileName.lastIndexOf(".");

		if (lastDot <= 0 || lastDot == fileName.length() - 1) {
			return null;
		}

		return fileName.substring(lastDot + 1).toLowerCase(Locale.ROOT);
	}

	private String calculateHash(MultipartFile file) {

		try {

			MessageDigest digest = MessageDigest.getInstance("SHA-256");

			byte[] bytes = digest.digest(file.getBytes());

			StringBuilder result = new StringBuilder();

			for (byte b : bytes) {
				result.append(String.format("%02x", b));
			}

			return result.toString();

		} catch (Exception e) {

			log.error("Unable to calculate file hash", e);

			throw new RuntimeException("Unable to calculate attachment hash", e);
		}
	}

	@Override
	public List<InboxMailDTO> getInbox(String userId) {

		if (userId == null || userId.trim().isEmpty()) {
			throw new RuntimeException("User session expired");
		}

		// =========================================================
		// GET LOGGED-IN USER
		// =========================================================

		User user = loginRepository.findById(userId)
				.orElseThrow(() -> new RuntimeException("User not found: " + userId));

		String emailId = user.getEmailId();

		if (emailId == null || emailId.trim().isEmpty()) {
			throw new RuntimeException("Email ID not configured for user: " + userId);
		}

		// =========================================================
		// GET RECIPIENT RECORDS
		// =========================================================

		List<MailRecipient> recipients = mailRecipientRepository.findByEmailIdOrderByMailIdDesc(emailId.trim());

		// =========================================================
		// RESULT
		// =========================================================

		List<InboxMailDTO> result = new ArrayList<>();

		// =========================================================
		// LOOP RECIPIENTS
		// =========================================================

		for (MailRecipient recipient : recipients) {

			if (recipient == null) {
				continue;
			}

			// =====================================================
			// GET MAIL
			// =====================================================

			Mail mail = mailRepository.findById(recipient.getMailId()).orElse(null);

			if (mail == null) {
				continue;
			}

			// =====================================================
			// GET SENDER EMAIL
			// =====================================================

			String senderEmail = null;

			if (mail.getSenderId() != null) {

				User sender = loginRepository.findById(mail.getSenderId()).orElse(null);

				if (sender != null) {
					senderEmail = sender.getEmailId();
				}
			}

			// =====================================================
			// GET ATTACHMENTS
			// =====================================================

			List<MailAttachment> attachmentEntities = mailAttachmentRepository.findByMailId(mail.getId());

			System.out.println("INBOX MAIL ID = " + mail.getId() + " ATTACHMENT COUNT = "
					+ (attachmentEntities == null ? 0 : attachmentEntities.size()));

			// =====================================================
			// CONVERT ATTACHMENT ENTITY -> DTO
			// =====================================================

			List<MailAttachmentDTO> attachments = new ArrayList<>();

			if (attachmentEntities != null) {

				for (MailAttachment attachment : attachmentEntities) {

					if (attachment == null) {
						continue;
					}

					MailAttachmentDTO attachmentDTO = MailAttachmentDTO.builder()

							.id(attachment.getId())

							.attachmentType(attachment.getAttachmentType())

							.fileName(attachment.getFileName())

							.fileType(attachment.getFileType())

							.fileExtension(attachment.getFileExtension())

							.fileSize(attachment.getFileSize())

							.filePath(attachment.getFilePath())

							.storageFileName(attachment.getStorageFileName())

							.fileHash(attachment.getFileHash())

							.createdAt(attachment.getCreatedAt())

							.build();

					attachments.add(attachmentDTO);
				}
			}

			// =====================================================
			// GET TAGS
			// =====================================================

			List<String> tags = new ArrayList<>();

			List<MailTagMapping> tagMappings = mailTagMappingRepository.findByMailId(mail.getId());

			if (tagMappings != null) {

				for (MailTagMapping mapping : tagMappings) {

					if (mapping == null || mapping.getTagId() == null) {
						continue;
					}

					MailTag tag = mailTagRepository.findById(mapping.getTagId()).orElse(null);

					if (tag != null && tag.getTagName() != null) {
						tags.add(tag.getTagName());
					}
				}
			}

			// =====================================================
			// BUILD DTO
			// =====================================================

			InboxMailDTO dto = InboxMailDTO.builder()

					// =====================================
					// RECIPIENT INFORMATION
					// =====================================

					.id(recipient.getId())

					.mailId(recipient.getMailId()).parentMailId(mail.getParentMailId())

					.threadId(mail.getThreadId() != null ? mail.getThreadId() : mail.getId())
					.userId(recipient.getUserId())

					.recipientType(recipient.getRecipientType() != null ? recipient.getRecipientType().name() : null)

					.emailId(recipient.getEmailId())

					.delivered(Boolean.TRUE.equals(recipient.getDelivered()))

					.read(Boolean.TRUE.equals(recipient.getRead()))

					.readAt(recipient.getReadAt())

					.acknowledged(Boolean.TRUE.equals(recipient.getAcknowledged()))

					.acknowledgedAt(recipient.getAcknowledgedAt())

					.replied(Boolean.TRUE.equals(recipient.getReplied()))

					.repliedAt(recipient.getRepliedAt())

					// =====================================
					// MAIL INFORMATION
					// =====================================

					.subject(mail.getSubject())

					.body(mail.getBody())

					.referenceId(mail.getReferenceId())

					.senderId(mail.getSenderId())

					.senderEmail(senderEmail)

					.createdAt(mail.getCreatedAt())

					.sentAt(mail.getSentAt())

					.starred(Boolean.TRUE.equals(mail.getStarred()))

					.draft(Boolean.TRUE.equals(mail.getDraft()))

					.archived(Boolean.TRUE.equals(mail.getArchived()))

					.deleted(Boolean.TRUE.equals(mail.getDeleted()))

					// =====================================
					// CATEGORY
					// =====================================

					.category(mail.getCategory())

					// =====================================
					// RESPONSE DATE
					// =====================================

					.targetResponseDate(mail.getTargetResponseDate())

					// =====================================
					// REQUIRED RESPONSE
					// =====================================

					.requiredResponse(Boolean.TRUE.equals(mail.getRequiredResponse()))

					// =====================================
					// PRIORITY
					// =====================================

					.priority(mail.getPriority() != null ? mail.getPriority().name() : null)

					// =====================================
					// TAGS
					// =====================================

					.tags(tags)

					// =====================================
					// ATTACHMENTS
					// =====================================

					.attachments(attachments)

					.build();

			// =====================================================
			// ADD RESULT
			// =====================================================

			result.add(dto);
		}

		return result;
	}
	// GET MAIL BY ID
	// =========================================================

	@Override
	public Mail getMailById(Long mailId) {

		return mailRepository.findById(mailId).orElseThrow(() -> new RuntimeException("Mail not found: " + mailId));
	}

//	@Override
//	public MailDetailsDTO getMailById(Long mailId) {
//
//	    // =====================================================
//	    // 1. GET MAIL
//	    // =====================================================
//
//	    Mail mail = mailRepository.findById(mailId)
//	            .orElseThrow(() ->
//	                    new RuntimeException(
//	                            "Mail not found: " + mailId
//	                    )
//	            );
//
//
//	    // =====================================================
//	    // 2. CREATE DTO
//	    // =====================================================
//
//	    MailDetailsDTO dto = new MailDetailsDTO();
//
//
//	    // =====================================================
//	    // 3. BASIC MAIL DETAILS
//	    // =====================================================
//
//	    dto.setId(mail.getId());
//	    dto.setSubject(mail.getSubject());
//	    dto.setBody(mail.getBody());
//	    dto.setSenderId(mail.getSenderId());
//
//	    dto.setStatus(
//	            mail.getStatus() != null
//	                    ? mail.getStatus().name()
//	                    : null
//	    );
//
//	    dto.setDraft(mail.getDraft());
//	    dto.setStarred(mail.getStarred());
//	    dto.setArchived(mail.getArchived());
//	    dto.setDeleted(mail.getDeleted());
//
//	    dto.setCreatedAt(mail.getCreatedAt());
//	    dto.setSentAt(mail.getSentAt());
//
//	    dto.setReferenceId(mail.getReferenceId());
//	    dto.setCategory(mail.getCategory());
//
//	    dto.setRequiredResponse(mail.getRequiredResponse());
//	    dto.setTargetResponseDate(mail.getTargetResponseDate());
//
//	    dto.setPriority(
//	            mail.getPriority() != null
//	                    ? mail.getPriority().name()
//	                    : null
//	    );
//
//
//	    // =====================================================
//	    // 4. GET RECIPIENTS
//	    // =====================================================
//
//	    List<MailRecipient> recipients =
//	            mailRecipientRepository.findByMailId(mailId);
//
//
//	    // --------------------------
//	    // TO
//	    // --------------------------
//
//	    List<MailRecipientDTO> to =
//	            recipients.stream()
//	                    .filter(r ->
//	                            r.getRecipientType() == RecipientType.TO
//	                    )
//	                    .map(this::convertRecipientToDTO)
//	                    .toList();
//
//
//	    // --------------------------
//	    // CC
//	    // --------------------------
//
//	    List<MailRecipientDTO> cc =
//	            recipients.stream()
//	                    .filter(r ->
//	                            r.getRecipientType() == RecipientType.CC
//	                    )
//	                    .map(this::convertRecipientToDTO)
//	                    .toList();
//
//
//	    // --------------------------
//	    // BCC
//	    // --------------------------
//
//	    List<MailRecipientDTO> bcc =
//	            recipients.stream()
//	                    .filter(r ->
//	                            r.getRecipientType() == RecipientType.BCC
//	                    )
//	                    .map(this::convertRecipientToDTO)
//	                    .toList();
//
//
//	    dto.setTo(to);
//	    dto.setCc(cc);
//	    dto.setBcc(bcc);
//
//
//	    // =====================================================
//	    // 5. GET ATTACHMENTS
//	    // =====================================================
//
//	    List<MailAttachment> attachments =
//	            mailAttachmentRepository.findByMailId(mailId);
//
//
//	    List<MailAttachmentDTO> attachmentDTOs =
//	            attachments.stream()
//	                    .map(this::convertAttachmentToDTO)
//	                    .toList();
//
//
//	    dto.setAttachments(attachmentDTOs);
//
//
//	    // =====================================================
//	    // 6. GET REPOSITORY DOCUMENTS
//	    // =====================================================
//
//	    List<MailRepositoryDocument> repositoryDocuments =
//	            mailRepositoryDocumentRepository
//	                    .findByMailId(mailId);
//
//
//	    List<MailRepositoryDocumentDTO> repositoryDocumentDTOs =
//	            repositoryDocuments.stream()
//	                    .map(this::convertRepositoryDocumentToDTO)
//	                    .toList();
//
//
//	    dto.setRepositoryDocuments(repositoryDocumentDTOs);
//
//
//	    // =====================================================
//	    // 7. GET TAGS
//	    // =====================================================
//
//	    List<MailTagMapping> tagMappings =
//	            mailTagMappingRepository.findByMailId(mailId);
//
//
//	    List<String> tags =
//	            tagMappings.stream()
//	                    .map(MailTagMapping::getTagId)
//	                    .map(tagId ->
//	                            mailTagRepository.findById(tagId)
//	                                    .map(MailTag::getTagName)
//	                                    .orElse(null)
//	                    )
//	                    .filter(tag -> tag != null)
//	                    .toList();
//
//
//	    dto.setTags(tags);
//
//
//	    return dto;
//	}

	private MailRecipientDTO convertRecipientToDTO(MailRecipient recipient) {

		MailRecipientDTO dto = new MailRecipientDTO();

		dto.setId(recipient.getId());
		dto.setUserId(recipient.getUserId());
		dto.setEmailId(recipient.getEmailId());

		dto.setRecipientType(recipient.getRecipientType() != null ? recipient.getRecipientType().name() : null);

		dto.setDelivered(recipient.getDelivered());
		dto.setRead(recipient.getRead());
		dto.setReadAt(recipient.getReadAt());

		dto.setAcknowledged(recipient.getAcknowledged());

		dto.setAcknowledgedAt(recipient.getAcknowledgedAt());

		dto.setReplied(recipient.getReplied());

		dto.setRepliedAt(recipient.getRepliedAt());

		return dto;
	}

	private MailAttachmentDTO convertAttachmentToDTO(MailAttachment attachment) {

		MailAttachmentDTO dto = new MailAttachmentDTO();

		dto.setId(attachment.getId());
		dto.setAttachmentType(attachment.getAttachmentType());
		dto.setFileName(attachment.getFileName());
		dto.setFileType(attachment.getFileType());
		dto.setFileExtension(attachment.getFileExtension());
		dto.setFileSize(attachment.getFileSize());
		dto.setFilePath(attachment.getFilePath());
		dto.setStorageFileName(attachment.getStorageFileName());
		dto.setRepositoryDocuments(attachment.getRepositoryDocumentId());
		dto.setFileHash(attachment.getFileHash());
		dto.setCreatedAt(attachment.getCreatedAt());
		dto.setLinkedDocuments(attachment.getLinkedDocumentId());

		return dto;
	}

	private MailRepositoryDocumentDTO convertRepositoryDocumentToDTO(MailRepositoryDocument mailDocument) {

		MailRepositoryDocumentDTO dto = new MailRepositoryDocumentDTO();

		dto.setId(mailDocument.getId());

		if (mailDocument.getDocument() != null) {

			DocumentRepository document = mailDocument.getDocument();

			dto.setDocumentId(document.getId());

			dto.setDocumentName(document.getDocumentName());

			dto.setFileName(document.getFileName());

			dto.setFilePath(document.getFilePath());

			dto.setCategory(document.getCategory());
		}

		return dto;
	}

	@Override
	public MailDetailsDTO getMailDetailsById(Long mailId) {

		// =====================================================
		// GET MAIL
		// =====================================================
		Mail mail = mailRepository.findById(mailId)
				.orElseThrow(() -> new RuntimeException("Mail not found: " + mailId));

		MailDetailsDTO dto = new MailDetailsDTO();

		// =====================================================
		// BASIC MAIL DETAILS
		// =====================================================
		dto.setId(mail.getId());
		dto.setSubject(mail.getSubject());
		dto.setBody(mail.getBody());
		dto.setSenderId(mail.getSenderId());

		dto.setStatus(mail.getStatus() != null ? mail.getStatus().name() : null);

		dto.setDraft(mail.getDraft());
		dto.setStarred(mail.getStarred());
		dto.setArchived(mail.getArchived());
		dto.setDeleted(mail.getDeleted());

		dto.setCreatedAt(mail.getCreatedAt());
		dto.setSentAt(mail.getSentAt());

		dto.setReferenceId(mail.getReferenceId());
		dto.setCategory(mail.getCategory());

		dto.setRequiredResponse(mail.getRequiredResponse());
		dto.setTargetResponseDate(mail.getTargetResponseDate());

		dto.setPriority(mail.getPriority() != null ? mail.getPriority().name() : null);

		// =====================================================
		// RECIPIENTS - TO / CC / BCC
		// =====================================================
		List<MailRecipient> recipients = mailRecipientRepository.findByMailId(mailId);

		for (MailRecipient recipient : recipients) {

			if (recipient.getRecipientType() == RecipientType.TO) {

				if (recipient.getEmailId() != null) {
					dto.getTo().add(recipient.getEmailId());
				}

			} else if (recipient.getRecipientType() == RecipientType.CC) {

				if (recipient.getEmailId() != null) {
					dto.getCc().add(recipient.getEmailId());
				}

			} else if (recipient.getRecipientType() == RecipientType.BCC) {

				if (recipient.getEmailId() != null) {
					dto.getBcc().add(recipient.getEmailId());
				}
			}
		}

		// =====================================================
		// ATTACHMENTS
		// =====================================================
		List<MailAttachment> attachments = mailAttachmentRepository.findByMailId(mailId);

		List<MailAttachmentDTO> attachmentDTOs = new ArrayList<>();

		for (MailAttachment attachment : attachments) {

			MailAttachmentDTO attachmentDTO = new MailAttachmentDTO();

			attachmentDTO.setId(attachment.getId());

			attachmentDTO.setAttachmentType(attachment.getAttachmentType());

			attachmentDTO.setFileName(attachment.getFileName());

			attachmentDTO.setFileType(attachment.getFileType());

			attachmentDTO.setFileExtension(attachment.getFileExtension());

			attachmentDTO.setFileSize(attachment.getFileSize());

			attachmentDTO.setFilePath(attachment.getFilePath());

			attachmentDTO.setStorageFileName(attachment.getStorageFileName());

			/*
			 * Repository document ID
			 */
			attachmentDTO.setRepositoryDocuments(attachment.getRepositoryDocumentId());

			/*
			 * Linked document ID
			 */
			attachmentDTO.setLinkedDocuments(attachment.getLinkedDocumentId());

			/*
			 * If these fields exist in MailAttachment
			 */
			if (attachment.getFileHash() != null) {
				attachmentDTO.setFileHash(attachment.getFileHash());
			}

			if (attachment.getCreatedAt() != null) {
				attachmentDTO.setCreatedAt(attachment.getCreatedAt());
			}

			attachmentDTOs.add(attachmentDTO);
		}

		dto.setAttachments(attachmentDTOs);

		// =====================================================
		// REPOSITORY DOCUMENTS
		// =====================================================
		List<MailRepositoryDocumentDTO> repositoryDocumentDTOs = new ArrayList<>();

		if (mail.getRepositoryDocuments() != null) {

			for (MailRepositoryDocument link : mail.getRepositoryDocuments()) {

				if (link == null || link.getDocument() == null) {
					continue;
				}

				MailRepositoryDocumentDTO documentDTO = new MailRepositoryDocumentDTO();

				documentDTO.setId(link.getId());

				documentDTO.setDocumentId(link.getDocument().getId());

				/*
				 * These fields depend on your DocumentRepository entity. Use the actual getter
				 * names from that entity.
				 */
				documentDTO.setDocumentName(link.getDocument().getDocumentName());

				documentDTO.setFileName(link.getDocument().getFileName());

				documentDTO.setFilePath(link.getDocument().getFilePath());

				documentDTO.setCategory(link.getDocument().getCategory());

				repositoryDocumentDTOs.add(documentDTO);
			}
		}

		dto.setRepositoryDocuments(repositoryDocumentDTOs);

		// =====================================================
		// LINKED DOCUMENTS
		// =====================================================
		List<MailLinkedDocumentDTO> linkedDocumentDTOs = new ArrayList<>();

		if (mail.getLinkedDocuments() != null) {

			for (MailLinkedDocument link : mail.getLinkedDocuments()) {

				if (link == null || link.getDocument() == null) {
					continue;
				}

				MailLinkedDocumentDTO documentDTO = new MailLinkedDocumentDTO();

				documentDTO.setId(link.getId());

				documentDTO.setDocumentId(link.getDocument().getId());

				linkedDocumentDTOs.add(documentDTO);
			}
		}

		dto.setLinkedDocuments(linkedDocumentDTOs);

		// =====================================================
		// TAGS
		// =====================================================
		List<String> tags = new ArrayList<>();

		List<MailTagMapping> mailTags = mailTagMappingRepository.findByMailId(mailId);

		for (MailTagMapping mailTag : mailTags) {

			if (mailTag == null) {
				continue;
			}

			if (mailTag.getTagId() == null) {
				continue;
			}

			mailTagRepository.findById(mailTag.getTagId()).ifPresent(tag -> {

				if (tag.getTagName() != null) {
					tags.add(tag.getTagName());
				}
			});
		}

		dto.setTags(tags);

		return dto;
	}

	@Override
	public void markAsRead(Long mailId, String userId) {

		if (userId == null || userId.trim().isEmpty()) {

			throw new RuntimeException("User session expired");
		}

		List<MailRecipient> recipients = mailRecipientRepository.findByMailId(mailId);

		for (MailRecipient recipient : recipients) {

			// Compare USER ID
			if (userId.equals(recipient.getUserId())) {

				recipient.setRead(true);
				recipient.setReadAt(LocalDateTime.now());

				mailRecipientRepository.save(recipient);

				log.info("Mail marked as read. Mail ID: {}, User ID: {}", mailId, userId);

				return;
			}
		}

		throw new RuntimeException("User is not a recipient of this mail");
	}

	@Override
	@Transactional
	public MailActionResponse reply(Long mailId, MailActionRequest request, String loggedInUserId) throws Exception {

		// ============================================================
		// LOAD THE MAIL BEING REPLIED TO
		// ============================================================

		Mail repliedToMail = mailRepository.findById(mailId)
				.orElseThrow(() -> new RuntimeException("Mail not found: " + mailId));

		// ============================================================
		// DETERMINE THREAD ID
		// ============================================================

		Long threadId;

		if (repliedToMail.getThreadId() != null) {
			// Existing conversation
			threadId = repliedToMail.getThreadId();
		} else {
			// First/root mail
			threadId = repliedToMail.getId();
		}

		// ============================================================
		// FIND RECIPIENT
		// ============================================================

		List<String> to = new ArrayList<>();

		if (request.getTo() != null && !request.getTo().isEmpty()) {

			to.addAll(request.getTo());

		} else {

			if (repliedToMail.getSenderId() == null || repliedToMail.getSenderId().trim().isEmpty()) {

				throw new RuntimeException("Original sender not available");
			}

			String senderEmail = getEmailFromUserId(repliedToMail.getSenderId());

			to.add(senderEmail);
		}

		List<String> cc = request.getCc() != null ? new ArrayList<>(request.getCc()) : new ArrayList<>();

		List<String> bcc = request.getBcc() != null ? new ArrayList<>(request.getBcc()) : new ArrayList<>();

		// ============================================================
		// SUBJECT
		// ============================================================

		String subject = buildReplySubject(repliedToMail.getSubject());

		// ============================================================
		// BODY
		// ============================================================

		String body = request.getBody() != null ? request.getBody() : "";

		if (body.trim().isEmpty()) {
			throw new RuntimeException("Reply body is required");
		}

		// ============================================================
		// CREATE REPLY MAIL
		// ============================================================

		Mail newMail = createNewMail(repliedToMail, loggedInUserId, subject, body, MailAction.REPLY);

		// ============================================================
		// IMPORTANT RELATIONSHIP
		// ============================================================

		newMail.setParentMailId(repliedToMail.getId());

		// SAME THREAD
		newMail.setThreadId(threadId);

		// ============================================================
		// SAVE MAIL
		// ============================================================

		mailRepository.save(newMail);

		// ============================================================
		// SAVE RECIPIENTS
		// ============================================================

		saveRecipients(newMail.getId(), to, cc, bcc);

		// ============================================================
		// SEND EMAIL
		// ============================================================

		emailSenderService.sendMail(to, cc, bcc, subject, body, new ArrayList<>(), repliedToMail.getCategory(), false,
				null, repliedToMail.getPriority(), new ArrayList<>());

		// ============================================================
		// MARK ORIGINAL AS REPLIED
		// ============================================================

		markOriginalAsReplied(repliedToMail.getId(), loggedInUserId);

		// ============================================================
		// RESPONSE
		// ============================================================

		return buildResponse(newMail, to, cc, bcc, "Reply sent successfully");
	}

	private String getEmailFromUserId(String userId) {

		if (userId == null || userId.trim().isEmpty()) {
			throw new RuntimeException("User ID is empty");
		}

		User user = loginRepository.findByUserId(userId)
				.orElseThrow(() -> new RuntimeException("User not found: " + userId));

		if (user.getEmailId() == null || user.getEmailId().trim().isEmpty()) {

			throw new RuntimeException("Email address not found for user: " + userId);
		}

		return user.getEmailId().trim();
	}
	// ============================================================
	// REPLY ALL
	// ============================================================

	
	@Override
	@Transactional
	public MailActionResponse replyAll(
	        Long mailId,
	        MailActionRequest request,
	        String loggedInUserId) throws Exception {

	    // 1. Get the mail being replied to
	    Mail repliedToMail = mailRepository.findById(mailId)
	            .orElseThrow(() ->
	                    new RuntimeException("Mail not found: " + mailId));

	    // 2. Resolve the existing thread
	    Long threadId;

	    if (repliedToMail.getThreadId() != null) {
	        threadId = repliedToMail.getThreadId();
	    } else {
	        threadId = repliedToMail.getId();
	    }

	    System.out.println("========== REPLY ALL ==========");
	    System.out.println("Original Mail ID : " + repliedToMail.getId());
	    System.out.println("Original Thread ID : " + repliedToMail.getThreadId());
	    System.out.println("Resolved Thread ID : " + threadId);
	    System.out.println("Original Parent ID : " + repliedToMail.getParentMailId());
	    System.out.println("================================");


	    // 3. Build recipients
	    List<String> to = new ArrayList<>();
	    List<String> cc = new ArrayList<>();
	    List<String> bcc = new ArrayList<>();

	    if (request.getTo() != null) {
	        to.addAll(request.getTo());
	    }

	    if (request.getCc() != null) {
	        cc.addAll(request.getCc());
	    }

	    if (request.getBcc() != null) {
	        bcc.addAll(request.getBcc());
	    }

	    if (to.isEmpty() && cc.isEmpty()) {
	        throw new RuntimeException("No recipient available for Reply All");
	    }


	    // 4. Subject
	    String subject = buildReplySubject(repliedToMail.getSubject());

	    // 5. Body
	    String body = request.getBody() != null
	            ? request.getBody()
	            : "";

	    if (body.trim().isEmpty()) {
	        throw new RuntimeException("Reply body is required");
	    }


	    // 6. Create new mail
	    Mail newMail = createNewMail(
	            repliedToMail,
	            loggedInUserId,
	            subject,
	            body,
	            MailAction.REPLY_ALL
	    );


	    // =====================================================
	    // THIS IS THE IMPORTANT PART
	    // =====================================================

	    newMail.setParentMailId(repliedToMail.getId());
	    newMail.setThreadId(threadId);

	    // =====================================================


	    // 7. Save mail
	    Mail savedMail = mailRepository.save(newMail);

	    System.out.println("========== NEW REPLY ALL ==========");
	    System.out.println("New Mail ID      : " + savedMail.getId());
	    System.out.println("Parent Mail ID   : " + savedMail.getParentMailId());
	    System.out.println("Thread ID        : " + savedMail.getThreadId());
	    System.out.println("Mail Action      : " + savedMail.getMailAction());
	    System.out.println("====================================");


	    // 8. Save recipients
	    saveRecipients(
	            savedMail.getId(),
	            to,
	            cc,
	            bcc
	    );


	    // 9. Send email
	    emailSenderService.sendMail(
	            to,
	            cc,
	            bcc,
	            subject,
	            body,
	            new ArrayList<>(),
	            repliedToMail.getCategory(),
	            false,
	            null,
	            repliedToMail.getPriority(),
	            new ArrayList<>()
	    );


	    // 10. Mark original as replied
	    markOriginalAsReplied(
	            repliedToMail.getId(),
	            loggedInUserId
	    );


	    // 11. Response
	    return buildResponse(
	            savedMail,
	            to,
	            cc,
	            bcc,
	            "Reply All sent successfully"
	    );
	}
	
	private boolean isEmail(String value) {

	    if (value == null ||
	            value.trim().isEmpty()) {

	        return false;
	    }

	    return value.trim().matches(
	            "^[A-Za-z0-9+_.-]+@[A-Za-z0-9.-]+$"
	    );
	}

	@Override
	@Transactional
	public MailActionResponse forward(
	        Long mailId,
	        MailActionRequest request,
	        String loggedInUserId) throws Exception {

	    // ============================================================
	    // 1. LOAD ORIGINAL MAIL
	    // ============================================================

	    System.out.println("========== FORWARD START ==========");

	    System.out.println("Input mailId       : " + mailId);
	    System.out.println("Logged user        : " + loggedInUserId);

	    Mail repliedToMail = mailRepository.findById(mailId)
	            .orElseThrow(() ->
	                    new RuntimeException("Mail not found: " + mailId));

	    System.out.println("Loaded mail ID     : " + repliedToMail.getId());
	    System.out.println("Loaded parent ID   : " + repliedToMail.getParentMailId());
	    System.out.println("Loaded thread ID   : " + repliedToMail.getThreadId());
	    System.out.println("Loaded subject     : " + repliedToMail.getSubject());

	    System.out.println("==================================");


	    // ============================================================
	    // 2. DETERMINE THREAD ID
	    // ============================================================

	    Long threadId = repliedToMail.getThreadId();

	    if (threadId == null) {
	        threadId = repliedToMail.getId();
	    }

	    System.out.println("Resolved thread ID: " + threadId);


	    // ============================================================
	    // 3. TO RECIPIENTS
	    // ============================================================

	    List<String> to =
	            request.getTo() != null
	                    ? new ArrayList<>(request.getTo())
	                    : new ArrayList<>();

	    if (to.isEmpty()) {
	        throw new RuntimeException(
	                "Forward recipient is required");
	    }


	    // ============================================================
	    // 4. VALIDATE TO RECIPIENTS
	    // ============================================================

	    for (String email : to) {

	        if (email == null || email.trim().isEmpty()) {
	            throw new RuntimeException(
	                    "Forward recipient cannot be empty");
	        }

	        if (!isEmail(email)) {
	            throw new RuntimeException(
	                    "Invalid forward recipient email: " + email);
	        }
	    }


	    // ============================================================
	    // 5. CC
	    // ============================================================

	    List<String> cc =
	            request.getCc() != null
	                    ? new ArrayList<>(request.getCc())
	                    : new ArrayList<>();


	    // ============================================================
	    // 6. BCC
	    // ============================================================

	    List<String> bcc =
	            request.getBcc() != null
	                    ? new ArrayList<>(request.getBcc())
	                    : new ArrayList<>();


	    // ============================================================
	    // 7. SUBJECT
	    // ============================================================

	    String subject =
	            buildForwardSubject(
	                    repliedToMail.getSubject()
	            );


	    // ============================================================
	    // 8. BODY
	    // ============================================================

	    String body =
	            request.getBody() != null
	                    ? request.getBody()
	                    : "";

	    /*
	     * If frontend did not send a body,
	     * use the original mail body.
	     */
	    if (body.trim().isEmpty()) {
	        body = repliedToMail.getBody();
	    }

	    if (body == null || body.trim().isEmpty()) {
	        throw new RuntimeException(
	                "Forward body is required");
	    }


	    // ============================================================
	    // 9. CREATE NEW MAIL
	    // ============================================================

	    Mail newMail = createNewMail(
	            repliedToMail,
	            loggedInUserId,
	            subject,
	            body,
	            MailAction.FORWARD
	    );


	    // ============================================================
	    // 10. SET THREAD RELATIONSHIP
	    // ============================================================

	    /*
	     * The mail being forwarded becomes the parent.
	     *
	     * Example:
	     *
	     * 221 -> 226 -> 240 -> 244
	     *
	     * Forward 244:
	     *
	     * 221 -> 226 -> 240 -> 244 -> NEW
	     */

	    newMail.setParentMailId(
	            repliedToMail.getId()
	    );

	    /*
	     * Keep the same conversation/thread.
	     */
	    newMail.setThreadId(threadId);


	    // ============================================================
	    // 11. DEBUG BEFORE SAVE
	    // ============================================================

	    System.out.println(
	            "========== FORWARD BEFORE SAVE ==========");

	    System.out.println(
	            "New mail ID        : " + newMail.getId());

	    System.out.println(
	            "New parent ID      : " +
	                    newMail.getParentMailId());

	    System.out.println(
	            "New thread ID      : " +
	                    newMail.getThreadId());

	    System.out.println(
	            "New action         : " +
	                    newMail.getMailAction());

	    System.out.println(
	            "New subject        : " +
	                    newMail.getSubject());

	    System.out.println(
	            "New sender         : " +
	                    newMail.getSenderId());

	    System.out.println(
	            "New status         : " +
	                    newMail.getStatus());

	    System.out.println(
	            "=========================================");


	    // ============================================================
	    // 12. SAVE MAIL
	    // ============================================================

	    Mail savedMail = mailRepository.save(newMail);


	    // ============================================================
	    // 13. DEBUG AFTER SAVE
	    // ============================================================

	    System.out.println(
	            "========== FORWARD AFTER SAVE ==========");

	    System.out.println(
	            "Saved mail ID      : " +
	                    savedMail.getId());

	    System.out.println(
	            "Saved parent ID    : " +
	                    savedMail.getParentMailId());

	    System.out.println(
	            "Saved thread ID    : " +
	                    savedMail.getThreadId());

	    System.out.println(
	            "Saved action       : " +
	                    savedMail.getMailAction());

	    System.out.println(
	            "Saved subject      : " +
	                    savedMail.getSubject());

	    System.out.println(
	            "========================================");


	    // ============================================================
	    // 14. VALIDATE GENERATED ID
	    // ============================================================

	    if (savedMail.getId() == null) {
	        throw new RuntimeException(
	                "Forward mail was saved but ID was not generated");
	    }


	    // ============================================================
	    // 15. SAVE RECIPIENTS
	    // ============================================================

	    saveRecipients(
	            savedMail.getId(),
	            to,
	            cc,
	            bcc
	    );


	    // ============================================================
	    // 16. COPY ATTACHMENTS
	    // ============================================================

	    copyAttachments(
	            repliedToMail.getId(),
	            savedMail.getId()
	    );


	    // ============================================================
	    // 17. LOAD COPIED ATTACHMENTS
	    // ============================================================

	    List<MailAttachment> attachments =
	            mailAttachmentRepository
	                    .findByMailId(
	                            savedMail.getId()
	                    );


	    System.out.println(
	            "Forward attachments: " +
	                    attachments.size());


	    // ============================================================
	    // 18. SEND EMAIL
	    // ============================================================

	    emailSenderService.sendMail(
	            to,
	            cc,
	            bcc,
	            subject,
	            body,
	            attachments,
	            repliedToMail.getCategory(),
	            false,
	            null,
	            repliedToMail.getPriority(),
	            new ArrayList<>()
	    );


	    // ============================================================
	    // 19. FINAL DEBUG
	    // ============================================================

	    System.out.println(
	            "========== FORWARD COMPLETE ==========");

	    System.out.println(
	            "Mail ID            : " +
	                    savedMail.getId());

	    System.out.println(
	            "Parent Mail ID     : " +
	                    savedMail.getParentMailId());

	    System.out.println(
	            "Thread ID          : " +
	                    savedMail.getThreadId());

	    System.out.println(
	            "Mail Action        : " +
	                    savedMail.getMailAction());

	    System.out.println(
	            "To                 : " + to);

	    System.out.println(
	            "CC                 : " + cc);

	    System.out.println(
	            "BCC                : " + bcc);

	    System.out.println(
	            "======================================");


	    // ============================================================
	    // 20. RESPONSE
	    // ============================================================

	    return buildResponse(
	            savedMail,
	            to,
	            cc,
	            bcc,
	            "Mail forwarded successfully"
	    );
	}
	private Mail getThreadRoot(Long mailId) {

		Mail current = mailRepository.findById(mailId)
				.orElseThrow(() -> new RuntimeException("Mail not found: " + mailId));

		while (current.getParentMailId() != null) {

			Long parentId = current.getParentMailId();

			current = mailRepository.findById(parentId)
					.orElseThrow(() -> new RuntimeException("Parent mail not found: " + parentId));
		}

		return current;
	}

	@Override
	public MailActionResponse performMailAction(Long mailId, MailActionRequest request, String loggedInUserId)
			throws Exception {

		if (request == null || request.getAction() == null) {

			throw new RuntimeException("Mail action is required");
		}

		switch (request.getAction()) {

		case REPLY:

			return reply(mailId, request, loggedInUserId);

		case REPLY_ALL:

			return replyAll(mailId, request, loggedInUserId);

		case FORWARD:

			return forward(mailId, request, loggedInUserId);

		default:

			throw new RuntimeException("Unsupported mail action");
		}
	}

	// ============================================================
	// CREATE NEW MAIL
	// ============================================================

	private Mail createNewMail(Mail originalMail, String loggedInUserId, String subject, String body,
			MailAction action) {

		Mail mail = new Mail();

		mail.setSenderId(loggedInUserId);

		mail.setSubject(subject);

		mail.setBody(body);

		mail.setStatus(MailStatus.SENT);

		mail.setDraft(false);

		mail.setStarred(false);

		mail.setArchived(false);

		mail.setDeleted(false);

		mail.setCreatedAt(LocalDateTime.now());

		mail.setSentAt(LocalDateTime.now());

		mail.setReferenceId(generateReferenceId());

		mail.setCategory(originalMail.getCategory());

		mail.setRequiredResponse(false);

		mail.setPriority(originalMail.getPriority());

		mail.setMailAction(action);
		return mail;
	}

	// ============================================================
	// SAVE RECIPIENTS
	// ============================================================

	private void saveRecipients(Long mailId, List<String> to, List<String> cc, List<String> bcc) {

		saveRecipientType(mailId, to, RecipientType.TO);

		saveRecipientType(mailId, cc, RecipientType.CC);

		saveRecipientType(mailId, bcc, RecipientType.BCC);
	}

	private void saveRecipientType(Long mailId, List<String> values, RecipientType type) {

		if (values == null || values.isEmpty()) {
			return;
		}

		for (String value : values) {

			if (value == null || value.trim().isEmpty()) {
				continue;
			}

			String userId = null;
			String emailId = null;

			// ========================================================
			// EMAIL PROVIDED
			// ========================================================

			if (isEmail(value)) {

				emailId = value.trim();
				userId = getUserIdByEmail(emailId);

			} else {

				userId = value.trim();

				emailId = getEmailFromUserId(userId);
			}
			MailRecipient recipient = new MailRecipient();

			recipient.setMailId(mailId);

			recipient.setUserId(userId);

			recipient.setEmailId(emailId);

			recipient.setRecipientType(type);

			recipient.setDelivered(true);

			recipient.setRead(false);

			recipient.setAcknowledged(false);

			recipient.setReplied(false);

			mailRecipientRepository.save(recipient);
		}
	}

	private String getUserIdByEmail(String email) {

		List<User> users = loginRepository.findByEmailId(email.trim());

		if (users == null || users.isEmpty()) {
			throw new RuntimeException("User not found for email: " + email);
		}

		User user = users.get(0);

		return user.getUserId();
	}
	// ============================================================
	// MARK ORIGINAL REPLIED
	// ============================================================

	private void markOriginalAsReplied(Long mailId, String loggedInUserId) {

		mailRecipientRepository.findByMailIdAndUserId(mailId, loggedInUserId).ifPresent(recipient -> {

			recipient.setReplied(true);

			recipient.setRepliedAt(LocalDateTime.now());

			mailRecipientRepository.save(recipient);
		});
	}

	// ============================================================
	// COPY ATTACHMENTS
	// ============================================================

	private void copyAttachments(Long originalMailId, Long newMailId) {

		List<MailAttachment> attachments = mailAttachmentRepository.findByMailId(originalMailId);

		for (MailAttachment oldAttachment : attachments) {

			MailAttachment newAttachment = new MailAttachment();

			newAttachment.setMailId(newMailId);

			newAttachment.setAttachmentType(oldAttachment.getAttachmentType());

			newAttachment.setFileName(oldAttachment.getFileName());

			newAttachment.setFileType(oldAttachment.getFileType());

			newAttachment.setFileExtension(oldAttachment.getFileExtension());

			newAttachment.setFileSize(oldAttachment.getFileSize());

			newAttachment.setFilePath(oldAttachment.getFilePath());

			newAttachment.setStorageFileName(oldAttachment.getStorageFileName());

			newAttachment.setRepositoryDocumentId(oldAttachment.getRepositoryDocumentId());

			newAttachment.setFileHash(oldAttachment.getFileHash());

			newAttachment.setLinkedDocumentId(oldAttachment.getLinkedDocumentId());

			newAttachment.setCreatedAt(LocalDateTime.now());

			mailAttachmentRepository.save(newAttachment);
		}
	}

	// ============================================================
	// ORIGINAL MAIL
	// ============================================================

	private Mail getOriginalMail(Long mailId) {

		return mailRepository.findByIdAndDeletedFalse(mailId)
				.orElseThrow(() -> new RuntimeException("Mail not found: " + mailId));
	}

	// ============================================================
	// SUBJECT
	// ============================================================

	private String buildReplySubject(String subject) {

		if (subject == null || subject.trim().isEmpty()) {

			return "Re:";
		}

		if (subject.trim().toLowerCase().startsWith("re:")) {

			return subject;
		}

		return "Re: " + subject;
	}

	private String buildForwardSubject(String subject) {

		if (subject == null || subject.trim().isEmpty()) {

			return "Fwd:";
		}

		if (subject.trim().toLowerCase().startsWith("fwd:")) {

			return subject;
		}

		return "Fwd: " + subject;
	}

	// ============================================================
	// RESPONSE
	// ============================================================

	private MailActionResponse buildResponse(Mail mail, List<String> to, List<String> cc, List<String> bcc,
			String message) {

		return new MailActionResponse(true, message, mail.getId(), mail.getReferenceId(), to, cc, bcc);
	}

//	@Override
//	@Transactional
//	public boolean toggleStar(Long mailId, String userId) {
//
//	    Mail mail = mailRepository.findById(mailId)
//	            .orElseThrow(() ->
//	                    new RuntimeException(
//	                            "Mail not found with ID: " + mailId
//	                    )
//	            );
//
//	    // Any logged-in user can star/unstar
//	    boolean currentValue =
//	            Boolean.TRUE.equals(mail.getStarred());
//
//	    boolean newStarredValue = !currentValue;
//
//	    mail.setStarred(newStarredValue);
//
//	    mailRepository.save(mail);
//
//	    return newStarredValue;
//	}

	@Override
	@Transactional
	public boolean toggleStar(Long mailId, String userId) {

		if (mailId == null) {
			throw new RuntimeException("Mail ID is required");
		}

		if (userId == null || userId.trim().isEmpty()) {
			throw new RuntimeException("User ID is required");
		}

		userId = userId.trim();

		Mail mail = mailRepository.findById(mailId)
				.orElseThrow(() -> new RuntimeException("Mail not found with ID: " + mailId));

		System.out.println("MAIL SENDER ID : " + mail.getSenderId());

		boolean isSender = mail.getSenderId() != null && mail.getSenderId().trim().equals(userId);

		System.out.println("IS SENDER : " + isSender);

		if (isSender) {

			boolean currentValue = Boolean.TRUE.equals(mail.getStarred());

			boolean newValue = !currentValue;

			mail.setStarred(newValue);

			mailRepository.save(mail);

			System.out.println("SENDER STAR UPDATED : " + newValue);

			return newValue;
		}

		// =====================================================
		// 2. CHECK IF LOGGED-IN USER IS A RECIPIENT
		// =====================================================

		Optional<MailRecipient> recipientOptional = mailRecipientRepository.findByMailIdAndUserId(mailId, userId);

		System.out.println("RECIPIENT FOUND : " + recipientOptional.isPresent());

		if (recipientOptional.isPresent()) {

			MailRecipient recipient = recipientOptional.get();

			boolean currentValue = Boolean.TRUE.equals(recipient.getStarred());

			boolean newValue = !currentValue;

			recipient.setStarred(newValue);

			mailRecipientRepository.save(recipient);

			System.out.println("RECIPIENT STAR UPDATED : " + newValue);

			return newValue;
		}

		// =====================================================
		// 3. USER IS NOT SENDER OR RECIPIENT
		// =====================================================

		throw new RuntimeException("You do not have permission to star this mail");
	}

	@Override
	@Transactional
	public List<StarredMailDTO> getStarredMails(String userId) {

	    System.out.println("========== GET STARRED THREADS ==========");

	    Set<Long> threadIds = new HashSet<>();

	    // =====================================================
	    // 1. FIND STARRED RECEIVED MAILS
	    // =====================================================

	    List<MailRecipient> recipientStars =
	            mailRecipientRepository.findStarredRecipients(userId);

	    for (MailRecipient recipient : recipientStars) {

	        if (recipient == null || recipient.getMailId() == null) {
	            continue;
	        }

	        Mail mail = mailRepository
	                .findById(recipient.getMailId())
	                .orElse(null);

	        if (mail == null) {
	            continue;
	        }

	        Long threadId = mail.getThreadId();

	        if (threadId == null) {
	            threadId = mail.getId();
	        }

	        threadIds.add(threadId);
	    }

	    // =====================================================
	    // 2. FIND STARRED SENT MAILS
	    // =====================================================

	    List<Mail> sentStars =
	            mailRepository.findStarredSentMails(userId);

	    for (Mail mail : sentStars) {

	        if (mail == null || mail.getId() == null) {
	            continue;
	        }

	        Long threadId = mail.getThreadId();

	        if (threadId == null) {
	            threadId = mail.getId();
	        }

	        threadIds.add(threadId);
	    }

	    System.out.println("STARRED THREAD IDS: " + threadIds);

	    if (threadIds.isEmpty()) {
	        return new ArrayList<>();
	    }

	    // =====================================================
	    // 3. LOAD ALL MAILS IN THOSE THREADS
	    // =====================================================

	    List<Mail> threadMails =
	            mailRepository.findAllMessagesByThreadIds(threadIds);

	    System.out.println("TOTAL THREAD MAILS: " + threadMails.size());

	    for (Mail mail : threadMails) {

	        System.out.println(
	                "MAIL ID=" + mail.getId()
	                + " | THREAD=" + mail.getThreadId()
	                + " | PARENT=" + mail.getParentMailId()
	                + " | ACTION=" + mail.getMailAction()
	                + " | STARRED=" + mail.getStarred()
	        );
	    }

	    // =====================================================
	    // 4. BUILD DTO FOR EVERY MESSAGE
	    // =====================================================

	    List<StarredMailDTO> result = new ArrayList<>();

	    for (Mail mail : threadMails) {

	        if (mail == null || mail.getId() == null) {
	            continue;
	        }

	        boolean starredByUser = false;

	        // -------------------------------------------------
	        // SENT MAIL
	        // -------------------------------------------------

	        if (userId.equals(mail.getSenderId())) {

	            starredByUser =
	                    Boolean.TRUE.equals(mail.getStarred());

	        }

	        // -------------------------------------------------
	        // RECEIVED MAIL
	        // -------------------------------------------------

	        else {

	            Optional<MailRecipient> recipientOptional =
	                    mailRecipientRepository
	                            .findByMailIdAndUserId(
	                                    mail.getId(),
	                                    userId
	                            );

	            if (recipientOptional.isPresent()) {

	                starredByUser =
	                        Boolean.TRUE.equals(
	                                recipientOptional
	                                        .get()
	                                        .getStarred()
	                        );
	            }
	        }

	        StarredMailDTO dto =
	                buildStarredMailDTO(
	                        mail,
	                        userId,
	                        starredByUser
	                );

	        // IMPORTANT:
	        // We are returning the complete thread,
	        // not only starred messages.

	        result.add(dto);
	    }

	    // =====================================================
	    // 5. SORT NEWEST FIRST
	    // =====================================================

	    result.sort((a, b) -> {

	        if (a.getSentAt() == null && b.getSentAt() == null) {
	            return 0;
	        }

	        if (a.getSentAt() == null) {
	            return 1;
	        }

	        if (b.getSentAt() == null) {
	            return -1;
	        }

	        return b.getSentAt()
	                .compareTo(a.getSentAt());
	    });

	    System.out.println(
	            "RETURNING STARRED THREAD MESSAGES: "
	            + result.size()
	    );

	    System.out.println("========================================");

	    return result;
	}

	private StarredMailDTO buildStarredMailDTO(Mail mail, String userId, boolean recipientStarred) {

		StarredMailDTO dto = new StarredMailDTO();

		// =========================================================
		// BASIC MAIL DETAILS
		// =========================================================

		dto.setId(mail.getId());

		dto.setSubject(mail.getSubject());

		dto.setBody(mail.getBody());

		dto.setSenderId(mail.getSenderId());

		dto.setReferenceId(mail.getReferenceId());

		dto.setCategory(mail.getCategory());

		dto.setRequiredResponse(Boolean.TRUE.equals(mail.getRequiredResponse()));

		dto.setResponseDate(mail.getTargetResponseDate());

		dto.setPriority(mail.getPriority());

		dto.setCreatedAt(mail.getCreatedAt());

		dto.setSentAt(mail.getSentAt());

		dto.setParentMailId(mail.getParentMailId());
		dto.setThreadId(mail.getThreadId());


		dto.setMailAction(mail.getMailAction());

		// =========================================================
		// STARRED
		// =========================================================

		dto.setStarred(recipientStarred);
		// =========================================================
		// RECIPIENTS
		// =========================================================

		List<MailRecipient> recipients = mailRecipientRepository.findAllByMailId(mail.getId());

		List<String> to = new ArrayList<>();
		List<String> cc = new ArrayList<>();
		List<String> bcc = new ArrayList<>();

		for (MailRecipient recipient : recipients) {

			if (recipient == null) {
				continue;
			}

			String emailId = recipient.getEmailId();

			if (emailId == null || emailId.trim().isEmpty()) {
				continue;
			}

			if (recipient.getRecipientType() == RecipientType.TO) {

				to.add(emailId);

			} else if (recipient.getRecipientType() == RecipientType.CC) {

				cc.add(emailId);

			} else if (recipient.getRecipientType() == RecipientType.BCC) {

				bcc.add(emailId);
			}
		}

		dto.setTo(to);
		dto.setCc(cc);
		dto.setBcc(bcc);

	
		String senderEmail = "";

		if (mail.getSenderId() != null && !mail.getSenderId().trim().isEmpty()) {

			senderEmail = loginRepository.findByUserId(mail.getSenderId()).map(User::getEmailId).orElse("");
		}

		dto.setSenderEmail(senderEmail);

		// =========================================================
		// TAGS
		// =========================================================

		List<String> tags = new ArrayList<>();

		dto.setTags(tags);

		// =========================================================
		// ATTACHMENTS
		// =========================================================

		List<Object> attachments = new ArrayList<>();

		dto.setAttachments(attachments);

		// =========================================================
		// REPOSITORY DOCUMENT IDS
		// =========================================================

		List<Long> repositoryDocumentIds = new ArrayList<>();

		if (mail.getRepositoryDocuments() != null) {

			repositoryDocumentIds = mail.getRepositoryDocuments().stream()
					.filter(document -> document != null && document.getId() != null).map(document -> document.getId())
					.collect(Collectors.toList());
		}

		dto.setRepositoryDocumentIds(repositoryDocumentIds);

		// =========================================================
		// LINKED DOCUMENT IDS
		// =========================================================

		List<Long> linkedDocumentIds = new ArrayList<>();

		if (mail.getLinkedDocuments() != null) {

			linkedDocumentIds = mail.getLinkedDocuments().stream()
					.filter(document -> document != null && document.getId() != null).map(document -> document.getId())
					.collect(Collectors.toList());
		}

		dto.setLinkedDocumentIds(linkedDocumentIds);

		// =========================================================
		// RETURN
		// =========================================================

		return dto;
	}

	@Override
	@Transactional
	public void moveToTrash(Long mailId, String userId) {

		if (mailId == null) {
			throw new RuntimeException("Mail ID is required");
		}

		if (userId == null || userId.trim().isEmpty()) {
			throw new RuntimeException("User ID is required");
		}

		userId = userId.trim();

		System.out.println("=================================");
		System.out.println("MOVE MAIL TO TRASH");
		System.out.println("MAIL ID : " + mailId);
		System.out.println("USER ID : " + userId);
		System.out.println("=================================");

		Mail mail = mailRepository.findById(mailId)
				.orElseThrow(() -> new RuntimeException("Mail not found with ID: " + mailId));

		if (mail.getSenderId() != null && mail.getSenderId().trim().equals(userId)) {

			mail.setDeleted(true);

			mailRepository.save(mail);

			System.out.println("SENDER MAIL MOVED TO TRASH");

			return;
		}

		Optional<MailRecipient> recipientOptional = mailRecipientRepository.findByMailIdAndUserId(mailId, userId);

		if (recipientOptional.isPresent()) {

			MailRecipient recipient = recipientOptional.get();

			recipient.setDeleted(true);
			recipient.setDeletedAt(LocalDateTime.now());

			mailRecipientRepository.save(recipient);

			System.out.println("RECIPIENT MAIL MOVED TO TRASH");

			return;
		}

		/*
		 * ===================================================== 3. NO ACCESS
		 * =====================================================
		 */
		throw new RuntimeException("You do not have permission to delete this mail");
	}

	@Override
	@Transactional
	public List<TrashMailDTO> getTrashMails(String userId) {

		List<TrashMailDTO> result = new ArrayList<>();

		if (userId == null || userId.trim().isEmpty()) {
			return result;
		}

		userId = userId.trim();

		/*
		 * ===================================================== 1. RECEIVED MAILS IN
		 * TRASH =====================================================
		 */
		List<MailRecipient> deletedRecipients = mailRecipientRepository.findDeletedRecipients(userId);

		for (MailRecipient recipient : deletedRecipients) {

			if (recipient == null || recipient.getMailId() == null) {
				continue;
			}

			Mail mail = mailRepository.findById(recipient.getMailId()).orElse(null);

			if (mail == null) {
				continue;
			}

			TrashMailDTO dto = buildTrashMailDTO(mail, userId, recipient);

			result.add(dto);
		}

		/*
		 * ===================================================== 2. SENT MAILS IN TRASH
		 * =====================================================
		 */
		List<Mail> deletedSentMails = mailRepository.findDeletedSentMails(userId);

		for (Mail mail : deletedSentMails) {

			if (mail == null || mail.getId() == null) {
				continue;
			}

			boolean alreadyExists = result.stream()
					.anyMatch(dto -> dto.getId() != null && dto.getId().equals(mail.getId()));

			if (!alreadyExists) {

				TrashMailDTO dto = buildTrashMailDTO(mail, userId, null);

				result.add(dto);
			}
		}

		/*
		 * ===================================================== NEWEST FIRST
		 * =====================================================
		 */
		result.sort((a, b) -> {

			LocalDateTime dateA = a.getSentAt() != null ? a.getSentAt() : a.getCreatedAt();

			LocalDateTime dateB = b.getSentAt() != null ? b.getSentAt() : b.getCreatedAt();

			if (dateA == null && dateB == null) {
				return 0;
			}

			if (dateA == null) {
				return 1;
			}

			if (dateB == null) {
				return -1;
			}

			return dateB.compareTo(dateA);
		});

		return result;
	}

	private TrashMailDTO buildTrashMailDTO(Mail mail, String userId, MailRecipient recipient) {

		TrashMailDTO dto = new TrashMailDTO();

		dto.setId(mail.getId());
		dto.setSubject(mail.getSubject());
		dto.setBody(mail.getBody());
		dto.setSenderId(mail.getSenderId());
		dto.setReferenceId(mail.getReferenceId());
		dto.setCategory(mail.getCategory());
		dto.setThreadId(mail.getThreadId());
		dto.setParentMailId(mail.getParentMailId());
		dto.setMailAction(mail.getMailAction());

		dto.setRequiredResponse(Boolean.TRUE.equals(mail.getRequiredResponse()));

		dto.setResponseDate(mail.getTargetResponseDate());

		dto.setPriority(mail.getPriority());

		dto.setCreatedAt(mail.getCreatedAt());

		dto.setSentAt(mail.getSentAt());

		/*
		 * ===================================================== DELETED
		 * =====================================================
		 */
		dto.setDeleted(true);

		if (recipient != null) {

			dto.setDeletedBy(userId);

			dto.setDeletedAt(recipient.getDeletedAt());

			/*
			 * Recipient's own star state
			 */
			dto.setStarred(Boolean.TRUE.equals(recipient.getStarred()));

		} else {

			/*
			 * Sender's star state
			 */
			dto.setDeletedBy(userId);

			dto.setDeletedAt(null);

			dto.setStarred(Boolean.TRUE.equals(mail.getStarred()));
		}

		/*
		 * ===================================================== RECIPIENTS
		 * =====================================================
		 */
		List<MailRecipient> recipients = mailRecipientRepository.findAllByMailId(mail.getId());

		List<String> to = new ArrayList<>();
		List<String> cc = new ArrayList<>();
		List<String> bcc = new ArrayList<>();

		for (MailRecipient r : recipients) {

			if (r == null || r.getEmailId() == null || r.getEmailId().trim().isEmpty()) {
				continue;
			}

			if (r.getRecipientType() == RecipientType.TO) {

				to.add(r.getEmailId());

			} else if (r.getRecipientType() == RecipientType.CC) {

				cc.add(r.getEmailId());

			} else if (r.getRecipientType() == RecipientType.BCC) {

				bcc.add(r.getEmailId());
			}
		}

		dto.setTo(to);
		dto.setCc(cc);
		dto.setBcc(bcc);

		/*
		 * ===================================================== SENDER EMAIL
		 * =====================================================
		 */
		String senderEmail = "";

		if (mail.getSenderId() != null && !mail.getSenderId().trim().isEmpty()) {

			senderEmail = loginRepository.findByUserId(mail.getSenderId()).map(User::getEmailId).orElse("");
		}

		dto.setSenderEmail(senderEmail);

		/*
		 * ===================================================== TAGS
		 * =====================================================
		 */
		dto.setTags(new ArrayList<>());

		/*
		 * ===================================================== DOCUMENTS
		 * =====================================================
		 */
		List<Long> repositoryDocumentIds = new ArrayList<>();

		if (mail.getRepositoryDocuments() != null) {

			repositoryDocumentIds = mail.getRepositoryDocuments().stream()
					.filter(document -> document != null && document.getId() != null).map(document -> document.getId())
					.collect(Collectors.toList());
		}

		dto.setRepositoryDocumentIds(repositoryDocumentIds);

		List<Long> linkedDocumentIds = new ArrayList<>();

		if (mail.getLinkedDocuments() != null) {

			linkedDocumentIds = mail.getLinkedDocuments().stream()
					.filter(document -> document != null && document.getId() != null).map(document -> document.getId())
					.collect(Collectors.toList());
		}

		dto.setLinkedDocumentIds(linkedDocumentIds);

		return dto;
	}

	@Override
	@Transactional
	public void restoreFromTrash(Long mailId, String userId) {

		if (mailId == null) {
			throw new RuntimeException("Mail ID is required");
		}

		if (userId == null || userId.trim().isEmpty()) {
			throw new RuntimeException("User ID is required");
		}

		userId = userId.trim();

		Mail mail = mailRepository.findById(mailId)
				.orElseThrow(() -> new RuntimeException("Mail not found with ID: " + mailId));

		/*
		 * Sender restores sent mail.
		 */
		if (mail.getSenderId() != null && mail.getSenderId().trim().equals(userId)) {

			mail.setDeleted(false);

			mailRepository.save(mail);

			return;
		}

		/*
		 * Recipient restores received mail.
		 */
		Optional<MailRecipient> recipientOptional = mailRecipientRepository.findByMailIdAndUserId(mailId, userId);

		if (recipientOptional.isPresent()) {

			MailRecipient recipient = recipientOptional.get();

			recipient.setDeleted(false);
			recipient.setDeletedAt(null);

			mailRecipientRepository.save(recipient);

			return;
		}

		throw new RuntimeException("Mail not found in your trash");
	}

	@Override
	@Transactional
	public void permanentlyDeleteMail(Long mailId, String userId) {

		System.out.println("=================================");
		System.out.println("PERMANENT DELETE MAIL");
		System.out.println("MAIL ID : " + mailId);
		System.out.println("USER ID : " + userId);
		System.out.println("=================================");

		Mail mail = mailRepository.findByIdAndDeletedTrue(mailId)
				.orElseThrow(() -> new RuntimeException("Mail not found in trash"));

		/*
		 * Make sure the logged-in user is allowed to permanently delete this mail.
		 *
		 * Check sender first.
		 */
		boolean isSender = userId.equals(mail.getSenderId());

		/*
		 * Check whether user is one of the recipients.
		 */
		boolean isRecipient = mailRecipientRepository.findByMailId(mailId).stream()
				.anyMatch(recipient -> userId.equals(recipient.getUserId()));

		if (!isSender && !isRecipient) {

			throw new RuntimeException("You do not have permission to permanently delete this mail");
		}

		/*
		 * Delete recipient records first.
		 */
		mailRecipientRepository.deleteByMailId(mailId);

		/*
		 * Delete the mail itself.
		 */
		mailRepository.delete(mail);

		System.out.println("Mail permanently deleted: " + mailId);
	}
	
	
	@Override
	public List<InboxMailDTO> getMailsByLabel(
	        String labelName,
	        String userId) {

	    if (labelName == null || labelName.trim().isEmpty()) {
	        return new ArrayList<>();
	    }

	    // =====================================================
	    // NORMALIZE REQUESTED LABEL
	    // =====================================================

	    String requestedLabel = labelName.trim();

	    if (requestedLabel.startsWith("#")) {
	        requestedLabel = requestedLabel.substring(1);
	    }

	    requestedLabel = requestedLabel.trim();

	    // =====================================================
	    // GET USER INBOX
	    // =====================================================

	    List<InboxMailDTO> inboxMails = getInbox(userId);

	    List<InboxMailDTO> result = new ArrayList<>();

	    // =====================================================
	    // FILTER BY TAG
	    // =====================================================

	    for (InboxMailDTO mail : inboxMails) {

	        if (mail == null) {
	            continue;
	        }

	        List<String> tags = mail.getTags();

	        if (tags == null || tags.isEmpty()) {
	            continue;
	        }

	        for (String tag : tags) {

	            if (tag == null || tag.trim().isEmpty()) {
	                continue;
	            }

	            String dbTag = tag.trim();

	            // Remove # from database tag
	            if (dbTag.startsWith("#")) {
	                dbTag = dbTag.substring(1);
	            }

	            dbTag = dbTag.trim();

	            System.out.println(
	                "LABEL CHECK -> requested = ["
	                + requestedLabel
	                + "] , mailTag = ["
	                + dbTag
	                + "]"
	            );

	            if (dbTag.equalsIgnoreCase(requestedLabel)) {

	                result.add(mail);

	                break;
	            }
	        }
	    }

	    System.out.println(
	        "LABEL = " + labelName
	        + " | MATCHED MAILS = " + result.size()
	    );

	    return result;
	}
	
	@Override
	public Resource getAttachment(Long attachmentId) {

	    MailAttachment attachment = mailAttachmentRepository
	            .findById(attachmentId)
	            .orElseThrow(() ->
	                    new RuntimeException(
	                            "Attachment not found: " + attachmentId
	                    )
	            );

	    Path filePath;

	    // =====================================================
	    // LOCAL ATTACHMENT
	    // =====================================================

	    if ("LOCAL".equalsIgnoreCase(attachment.getAttachmentType())) {

	        String path = attachment.getFilePath();

	        if (path == null || path.trim().isEmpty()) {
	            throw new RuntimeException(
	                    "File path not found for attachment: " + attachmentId
	            );
	        }

	        filePath = Paths.get(path);

	        // If filePath points to directory and storage_file_name
	        // contains actual generated filename
	        if (Files.isDirectory(filePath)
	                && attachment.getStorageFileName() != null
	                && !attachment.getStorageFileName().trim().isEmpty()) {

	            filePath = filePath.resolve(
	                    attachment.getStorageFileName()
	            );
	        }

	    }

	    // =====================================================
	    // REPOSITORY ATTACHMENT
	    // =====================================================

	    else if ("REPOSITORY".equalsIgnoreCase(
	            attachment.getAttachmentType())) {

	        Long repositoryDocumentId =
	                attachment.getRepositoryDocumentId();

	        if (repositoryDocumentId == null) {
	            throw new RuntimeException(
	                    "Repository document ID not found for attachment: "
	                            + attachmentId
	            );
	        }

	        DocumentRepository document =
	        		documentRepository
	                        .findById(repositoryDocumentId)
	                        .orElseThrow(() ->
	                                new RuntimeException(
	                                        "Repository document not found: "
	                                                + repositoryDocumentId
	                                )
	                        );

	        if (document.getFilePath() == null
	                || document.getFilePath().trim().isEmpty()) {

	            throw new RuntimeException(
	                    "Repository file path not found: "
	                            + repositoryDocumentId
	            );
	        }

	        filePath = Paths.get(document.getFilePath());
	    }

	    else {

	        throw new RuntimeException(
	                "Unsupported attachment type: "
	                        + attachment.getAttachmentType()
	        );
	    }

	    // =====================================================
	    // CHECK FILE
	    // =====================================================

	    try {

	        if (!Files.exists(filePath)) {

	            throw new RuntimeException(
	                    "Attachment file does not exist: "
	                            + filePath
	            );
	        }

	        if (!Files.isRegularFile(filePath)) {

	            throw new RuntimeException(
	                    "Attachment path is not a file: "
	                            + filePath
	            );
	        }

	        Resource resource =
	                new UrlResource(filePath.toUri());

	        if (!resource.exists()
	                || !resource.isReadable()) {

	            throw new RuntimeException(
	                    "Attachment file is not readable: "
	                            + filePath
	            );
	        }

	        return resource;

	    } catch (IOException e) {

	        throw new RuntimeException(
	                "Failed to read attachment: "
	                        + e.getMessage(),
	                e
	        );
	    }
	}
}