package com.er.erbackend.service;

import java.io.File;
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
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.TreeSet;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

import java.util.List;
import java.util.Set;
import java.util.TreeSet;
import java.util.Objects;
import java.util.stream.Collectors;

import com.er.erbackend.entity.Contractor;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import com.er.erbackend.DTO.Contract;
import com.er.erbackend.DTO.CreateMailRequest;
import com.er.erbackend.DTO.DirectSendMailRequest;
import com.er.erbackend.DTO.InboxMailDTO;
import com.er.erbackend.DTO.MailAction;
import com.er.erbackend.DTO.MailActionRequest;
import com.er.erbackend.DTO.MailActionResponse;
import com.er.erbackend.DTO.MailAttachmentDTO;
import com.er.erbackend.DTO.MailDetailsDTO;
import com.er.erbackend.DTO.MailLinkedDocumentDTO;
import com.er.erbackend.DTO.MailPriority;
import com.er.erbackend.DTO.MailRecipientDTO;
import com.er.erbackend.DTO.MailRecipientInfoDTO;
import com.er.erbackend.DTO.MailRepositoryDocumentDTO;
import com.er.erbackend.DTO.MailStatus;
import com.er.erbackend.DTO.MailThreadMessageDTO;
import com.er.erbackend.DTO.RecipientType;
import com.er.erbackend.DTO.SendMailRequest;
import com.er.erbackend.DTO.SentMailDTO;
import com.er.erbackend.DTO.StarredMailDTO;
import com.er.erbackend.DTO.TrashMailDTO;
import com.er.erbackend.entity.Contractor;
import com.er.erbackend.entity.DocumentRepository;
import com.er.erbackend.entity.Mail;
import com.er.erbackend.entity.MailAttachment;
import com.er.erbackend.entity.MailLinkedDocument;
import com.er.erbackend.entity.MailRecipient;
import com.er.erbackend.entity.MailRepositoryDocument;
import com.er.erbackend.entity.MailTag;
import com.er.erbackend.entity.MailTagMapping;
import com.er.erbackend.entity.MailThreadMessage;
import com.er.erbackend.entity.MailThreadRecipient;
import com.er.erbackend.entity.User;
import com.er.erbackend.repo.ContractRepository;
import com.er.erbackend.repo.ContractorRepository;
import com.er.erbackend.repo.DocumentRepositoryRepository;
import com.er.erbackend.repo.IContractRepo;
import com.er.erbackend.repo.IContractorRepository;
import com.er.erbackend.repo.LoginRepository;
import com.er.erbackend.repo.MailAttachmentRepository;
import com.er.erbackend.repo.MailLinkedDocumentRepository;
import com.er.erbackend.repo.MailRecipientRepository;
import com.er.erbackend.repo.MailRepository;
import com.er.erbackend.repo.MailRepositoryDocumentRepository;
import com.er.erbackend.repo.MailTagMappingRepository;
import com.er.erbackend.repo.MailTagRepository;
import com.er.erbackend.repo.MailThreadMessageRepository;
import com.er.erbackend.repo.MailThreadRecipientRepository;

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

	@Autowired
	private IContractRepo contractRepository;

	@Autowired
	private IContractorRepository contractorRepository;

	@Autowired
	private MailThreadMessageRepository mailThreadMessageRepository;

	@Autowired
	private MailThreadRecipientRepository mailThreadRecipientRepository;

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
		mail.setCorrespondenceLetterNo(request.getCorrespondenceLetterNo());
		mail.setProjectId(request.getProjectId());

		String contractShortName = request.getContractShortName();

		if ((contractShortName == null || contractShortName.isBlank()) && request.getContractId() != null
				&& !request.getContractId().isBlank()) {

			Contract contract = contractRepository.findContractById(request.getContractId());

			if (contract != null) {
				contractShortName = contract.getContract_short_name();
			}
		}
//		mail.setContractShortName(request.getContractId());

		mail.setContractId(request.getContractId());
		mail.setContractShortName(contractShortName);

		// Generate and save Reference ID while saving the draft.
		String referenceId = resolveDraftReferenceId(null, request.getReferenceId(), request.getContractId(),
				contractShortName, userId, request.getToUserIds());

		mail.setReferenceId(referenceId);

		// =====================================================
		// SAVE MAIL FIRST
		// =====================================================

		Mail savedMail = mailRepository.save(mail);

		log.info("Draft mail saved. Mail ID: {}", savedMail.getId());

//		saveRepositoryDocuments(mail, request.getRepositoryDocumentIds());

		// =====================================================
		// SAVE RECIPIENTS - TO
		// =====================================================

		saveDraftRecipients(savedMail, request.getToUserIds(), RecipientType.TO);
		saveDraftRecipients(savedMail, request.getCcUserIds(), RecipientType.CC);
		saveDraftRecipients(savedMail, request.getBccUserIds(), RecipientType.BCC);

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

		if (mail == null || mail.getId() == null) {
			throw new IllegalArgumentException("Mail ID is required");
		}

		if (file == null || file.isEmpty()) {
			return;
		}

		// Validate the uploaded file.
		validateAttachment(file);

		// Safely extract the original filename.
		String originalFileName = file.getOriginalFilename();

		if (originalFileName == null || originalFileName.isBlank()) {
			originalFileName = "attachment";
		}

		originalFileName = Paths.get(originalFileName.replace("\\", "/")).getFileName().toString();

		// Extract the extension.
		String extension = getFileExtension(originalFileName);

		// Determine the MIME type and calculate the file hash.
		String contentType = getSafeContentType(file);

		if (contentType != null && contentType.length() > 150) {
			contentType = contentType.substring(0, 150);
		}

		String fileHash = calculateHash(file);

		// Save the physical file through the existing storage service.
		LocalDateTime createdAt = LocalDateTime.now();

		String storedPath = mailAttachmentStorageService.save(file, "outgoing", mail.getId(), createdAt);

		// Create the database attachment record.
		MailAttachment attachment = new MailAttachment();

		attachment.setMailId(mail.getId());
		attachment.setAttachmentType("LOCAL");
		attachment.setFileName(originalFileName);
		attachment.setFileType(contentType);
		attachment.setFileExtension(extension);
		attachment.setFileSize(file.getSize());

		// Store the actual path returned by the storage service.
		attachment.setFilePath(storedPath);
		attachment.setStorageFileName(storedPath);
		attachment.setFileHash(fileHash);

		attachment.setRepositoryDocumentId(null);
		attachment.setLinkedDocumentId(null);
		attachment.setCreatedAt(createdAt);

		mailAttachmentRepository.save(attachment);

		log.info("Mail attachment saved. Mail ID: {}, File: {}, Type: {}, Path: {}", mail.getId(), originalFileName,
				contentType, storedPath);
	}

	private void saveRepositoryDocument(Mail mail, Long documentId) {

		if (mail == null || mail.getId() == null || documentId == null) {
			return;
		}

		// Prevent duplicate mail-document links
		boolean alreadyLinked = mailRepositoryDocumentRepository.existsByMail_IdAndDocument_Id(mail.getId(),
				documentId);

		if (alreadyLinked) {
			log.info("Repository document already linked. Mail ID: {}, Document ID: {}", mail.getId(), documentId);
			return;
		}

		DocumentRepository document = documentRepository.findById(documentId)
				.orElseThrow(() -> new RuntimeException("Repository document not found: " + documentId));

		MailRepositoryDocument link = new MailRepositoryDocument();

		link.setMail(mail);
		link.setDocument(document);
		link.setCreatedAt(LocalDateTime.now());

		mailRepositoryDocumentRepository.save(link);

		log.info("Repository document linked. Mail ID: {}, Document ID: {}", mail.getId(), documentId);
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
	public Mail sendDraft(Long mailId, CreateMailRequest request, List<MultipartFile> files, String userId)
			throws Exception {

		// 1. Validate request and sender.
		if (userId == null || userId.isBlank()) {
			throw new RuntimeException("User ID is required");
		}

		if (mailId == null) {
			throw new RuntimeException("Draft ID is required");
		}

		if (request == null) {
			throw new RuntimeException("Mail request is required");
		}

		User sender = loginRepository.findById(userId.trim())
				.orElseThrow(() -> new RuntimeException("User not found: " + userId));

		// 2. Find existing draft.
		Mail mail = mailRepository.findById(mailId)
				.orElseThrow(() -> new RuntimeException("Draft not found: " + mailId));

		// 3. Verify draft ownership.
		if (mail.getSenderId() == null || !mail.getSenderId().equals(sender.getUserId())) {
			throw new RuntimeException("You are not allowed to send this draft");
		}

		if (!Boolean.TRUE.equals(mail.getDraft())) {
			throw new RuntimeException("Mail " + mailId + " is already sent");
		}

		// 4. Validate message.
		if (request.getToUserIds() == null
				|| request.getToUserIds().stream().noneMatch(id -> id != null && !id.isBlank())) {
			throw new RuntimeException("At least one TO recipient user ID is required");
		}

		if (request.getSubject() == null || request.getSubject().isBlank()) {
			throw new RuntimeException("Subject is required");
		}

		if (request.getBody() == null || request.getBody().isBlank()) {
			throw new RuntimeException("Message body is required");
		}

		// 5. Validate all recipient user IDs before changing the draft.
		List<String> toUserIds = request.getToUserIds() != null ? request.getToUserIds() : new ArrayList<>();

		List<String> ccUserIds = request.getCcUserIds() != null ? request.getCcUserIds() : new ArrayList<>();

		List<String> bccUserIds = request.getBccUserIds() != null ? request.getBccUserIds() : new ArrayList<>();

		Map<String, User> recipientUsers = new LinkedHashMap<>();

		List<String> allUserIds = new ArrayList<>();
		allUserIds.addAll(toUserIds);
		allUserIds.addAll(ccUserIds);
		allUserIds.addAll(bccUserIds);

		for (String recipientUserId : allUserIds) {
			if (recipientUserId == null || recipientUserId.isBlank()) {
				continue;
			}

			String normalizedId = recipientUserId.trim();

			User recipientUser = loginRepository.findById(normalizedId)
					.orElseThrow(() -> new RuntimeException("Recipient user not found: " + normalizedId));

			recipientUsers.put(recipientUser.getUserId(), recipientUser);
		}

		// 6. Update the existing draft.
		mail.setSubject(request.getSubject().trim());
		mail.setBody(request.getBody());
		mail.setReferenceId(request.getReferenceId());
		mail.setCategory(request.getCategory());
		mail.setRequiredResponse(request.getRequiredResponse());
		mail.setTargetResponseDate(request.getTargetResponseDate());

		mail.setPriority(request.getPriority() != null ? request.getPriority() : MailPriority.NORMAL);

		mail.setDraft(false);
		mail.setStatus(MailStatus.SENT);
		mail.setSentAt(LocalDateTime.now());

		mail.setCorrespondenceLetterNo(request.getCorrespondenceLetterNo());
		mail.setProjectId(request.getProjectId());

		String contractShortName = request.getContractShortName();

		if ((contractShortName == null || contractShortName.isBlank()) && request.getContractId() != null
				&& !request.getContractId().isBlank()) {

			Contract contract = contractRepository.findContractById(request.getContractId());

			if (contract != null) {
				contractShortName = contract.getContract_short_name();
			}
		}
		mail.setContractShortName(request.getContractShortName());

		// Preserve the existing createdAt and senderId.
		Mail savedMail = mailRepository.save(mail);

		// 7. Remove previous recipients from the draft.
		mailRecipientRepository.deleteByMailId(savedMail.getId());

		// 8. Create TO, CC, and BCC recipients using user IDs.
		List<MailRecipient> recipients = new ArrayList<>();

		addDraftInternalRecipients(savedMail.getId(), toUserIds, RecipientType.TO, recipientUsers, recipients);

		addDraftInternalRecipients(savedMail.getId(), ccUserIds, RecipientType.CC, recipientUsers, recipients);

		addDraftInternalRecipients(savedMail.getId(), bccUserIds, RecipientType.BCC, recipientUsers, recipients);

		if (recipients.isEmpty()) {
			throw new RuntimeException("At least one recipient is required");
		}

		// Internal delivery: no external email notification.
		for (MailRecipient recipient : recipients) {
			recipient.setDelivered(true);
		}

		mailRecipientRepository.saveAll(recipients);

		// 12. Save uploaded files to outgoing storage first.
		if (files != null && !files.isEmpty()) {
			for (MultipartFile file : files) {
				if (file != null && !file.isEmpty()) {
					saveLocalAttachment(mail.getId(), file);
				}
			}
		}

		// 13. Copy saved attachments to incoming storage.
		copyAttachmentsToIncoming(savedMail.getId());

		log.info("Draft sent internally. Mail ID: {}, recipient count: {}", savedMail.getId(), recipients.size());

		// 9. Save tags.
		if (request.getTags() != null) {
			saveMailTags(savedMail.getId(), request.getTags());
		}

		// 10. Save repository document links.
		if (request.getRepositoryDocumentIds() != null && !request.getRepositoryDocumentIds().isEmpty()) {

			saveRepositoryDocuments(savedMail, request.getRepositoryDocumentIds());

			for (Long documentId : request.getRepositoryDocumentIds()) {
				if (documentId != null) {
					linkRepositoryAttachment(savedMail.getId(), documentId);
				}
			}
		}

		// 11. Save linked documents.
		if (request.getLinkedDocumentIds() != null && !request.getLinkedDocumentIds().isEmpty()) {

			for (Long documentId : request.getLinkedDocumentIds()) {
				if (documentId != null) {
					saveLinkedDocument(savedMail, documentId);
					linkDocument(savedMail.getId(), documentId);
				}
			}
		}

		// 12. Save uploaded files.
		if (files != null) {
			for (MultipartFile file : files) {
				if (file != null && !file.isEmpty()) {
					saveLocalAttachment(mail.getId(), file);
				}
			}
		}

		log.info("Draft sent internally. Mail ID: {}, recipient count: {}", savedMail.getId(), recipients.size());

		return savedMail;
	}

	private void addDraftInternalRecipients(Long mailId, List<String> userIds, RecipientType recipientType,
			Map<String, User> recipientUsers, List<MailRecipient> recipients) {

		if (userIds == null) {
			return;
		}

		Set<String> addedUserIds = new HashSet<>();

		for (String recipientUserId : userIds) {
			if (recipientUserId == null || recipientUserId.isBlank()) {
				continue;
			}

			String normalizedId = recipientUserId.trim();
			User recipientUser = recipientUsers.get(normalizedId);

			if (recipientUser == null) {
				throw new RuntimeException("Recipient user not found: " + normalizedId);
			}

			String actualUserId = recipientUser.getUserId();

			if (!addedUserIds.add(actualUserId)) {
				continue;
			}

			MailRecipient recipient = new MailRecipient();
			recipient.setMailId(mailId);
			recipient.setUserId(actualUserId);
			recipient.setRecipientType(recipientType);
			recipient.setDelivered(true);
			recipient.setRead(false);
			recipient.setStarred(false);
			recipient.setAcknowledged(false);
			recipient.setReplied(false);

			recipients.add(recipient);
		}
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

		mail.setCorrespondenceLetterNo(request.getCorrespondenceLetterNo());
		mail.setProjectId(request.getProjectId());

		String contractId = request.getContractId();

		if (contractId == null || contractId.isBlank()) {
			contractId = mail.getContractId();
		}

		String contractShortName = request.getContractShortName();

		if (contractShortName == null || contractShortName.isBlank()) {
			contractShortName = mail.getContractShortName();
		}

		if ((contractShortName == null || contractShortName.isBlank()) && contractId != null && !contractId.isBlank()) {

			Contract contract = contractRepository.findContractById(contractId);

			if (contract != null) {
				contractShortName = contract.getContract_short_name();
			}
		}

		mail.setContractId(contractId);
		mail.setContractShortName(contractShortName);

		// Generate only if the draft does not already have a reference ID.
		String referenceId = resolveDraftReferenceId(mail.getReferenceId(), request.getReferenceId(), contractId,
				contractShortName, userId, request.getToUserIds());

		mail.setReferenceId(referenceId);
		Mail savedMail = mailRepository.save(mail);

		log.info("Draft updated. Mail ID: {}", savedMail.getId());
		// =====================================================
		// DELETE OLD RECIPIENTS
		// =====================================================

		mailRecipientRepository.deleteByMailId(mailId);

		// =====================================================
		// SAVE TO
		// =====================================================

		saveDraftRecipients(savedMail, request.getToUserIds(), RecipientType.TO);

		// =====================================================
		// SAVE CC
		// =====================================================

		saveDraftRecipients(savedMail, request.getCcUserIds(), RecipientType.CC);

		// =====================================================
		// SAVE BCC
		// =====================================================

		saveDraftRecipients(savedMail, request.getBccUserIds(), RecipientType.BCC);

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

		return savedMail;
	}

	@Override
	public List<Mail> getDrafts(String userId) {
		if (userId == null || userId.trim().isEmpty()) {
			throw new RuntimeException("User session expired");
		}

		return mailRepository.findBySenderIdAndStatusAndDraftTrueAndDeletedFalseOrderByCreatedAtDesc(userId,
				MailStatus.DRAFT);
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

		if (request.getToUserIds() == null || request.getToUserIds().isEmpty()) {

			throw new RuntimeException("At least one TO email is required");
		}
		Mail mail = new Mail();

		mail.setSubject(request.getSubject().trim());

		mail.setBody(request.getBody());

		mail.setSenderId(loggedInUserId);

//		mail.setReferenceId(generateReferenceId(loggedInUserId, request.getTo()));

//		mail.setReferenceId(generateReferenceId());

//		String referenceId = generateReferenceId(request.getContractShortName(), loggedInUserId);

		// Get recipient user IDs from the request
		List<String> toUserIds = request.getToUserIds();

		if (toUserIds == null || toUserIds.stream().noneMatch(id -> id != null && !id.isBlank())) {
			throw new IllegalArgumentException("At least one TO user ID is required");
		}

		// Get contract ID from the request
		String contractId = request.getContractId();

		if (contractId == null || contractId.isBlank()) {
			throw new IllegalArgumentException("Contract ID is required");
		}

		// Validate contract
		Contract contract = contractRepository.findContractById(contractId);

		if (contract == null) {
			throw new IllegalArgumentException("Contract not found: " + contractId);
		}

		// Get the first valid recipient user ID
		String firstRecipientUserId = toUserIds.stream().filter(id -> id != null && !id.isBlank()).findFirst()
				.orElseThrow(() -> new IllegalArgumentException("Recipient user ID is required"));

		String contractShortName = contract.getContract_short_name();

		String referenceId = generateReferenceId(contractShortName, contractId, loggedInUserId, firstRecipientUserId);

		mail.setReferenceId(referenceId);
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
		mail.setCorrespondenceLetterNo(request.getCorrespondenceLetterNo());
		mail.setContractShortName(request.getContractShortName());
		mail.setProjectId(request.getProjectId());

		// =====================================================
		// 3. SAVE MAIL
		// =====================================================

		Mail savedMail = mailRepository.save(mail);

		log.info("Mail saved successfully. Mail ID: {}", savedMail.getId());

		saveRepositoryDocuments(mail, request.getRepositoryDocumentIds());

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

					saveLocalAttachment(mail.getId(), file);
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

		if (request.getToUserIds() != null) {
			for (String recipientUserId : request.getToUserIds()) {
				if (recipientUserId != null && !recipientUserId.isBlank()) {
					recipients.add(createRecipient(savedMail.getId(), recipientUserId, RecipientType.TO));
				}
			}
		}

		if (request.getCcUserIds() != null) {
			for (String recipientUserId : request.getCcUserIds()) {
				if (recipientUserId != null && !recipientUserId.isBlank()) {
					recipients.add(createRecipient(savedMail.getId(), recipientUserId, RecipientType.CC));
				}
			}
		}

		if (request.getBccUserIds() != null) {
			for (String recipientUserId : request.getBccUserIds()) {
				if (recipientUserId != null && !recipientUserId.isBlank()) {
					recipients.add(createRecipient(savedMail.getId(), recipientUserId, RecipientType.BCC));
				}
			}
		}

		if (recipients.isEmpty()) {
			throw new IllegalArgumentException("At least one recipient is required");
		}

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
			emailSenderService.sendMail(request.getToUserIds(), request.getCcUserIds(), request.getBccUserIds(),
					request.getSubject(), request.getBody(), attachments, request.getCategory(),
					request.getRequiredResponse(), request.getTargetResponseDate(), request.getPriority(),
					request.getTags()

			);
			// =================================================
			// 11. MARK RECIPIENTS AS DELIVERED
			// =================================================

			for (MailRecipient recipient : recipients) {

				recipient.setDelivered(true);
			}

			mailRecipientRepository.saveAll(recipients);

			// Copy only after successful delivery.
			copyAttachmentsToIncoming(savedMail.getId());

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
			throw new IllegalArgumentException("Mail ID is required");
		}

		if (file == null || file.isEmpty()) {
			return;
		}

		validateAttachment(file);

		try {
			String originalFileName = file.getOriginalFilename();

			if (originalFileName == null || originalFileName.isBlank()) {
				throw new IllegalArgumentException("Attachment filename is missing");
			}

			originalFileName = originalFileName.trim().replace("\\", "/");

			originalFileName = originalFileName.substring(originalFileName.lastIndexOf("/") + 1);

			if (originalFileName.isBlank()) {
				throw new IllegalArgumentException("Attachment filename is missing");
			}

			String extension = getFileExtension(originalFileName);
			String contentType = getSafeContentType(file);
			String fileHash = calculateHash(file);

			LocalDateTime createdAt = LocalDateTime.now();

			String storedPath = mailAttachmentStorageService.save(file, "outgoing", mailId, createdAt);

			MailAttachment attachment = new MailAttachment();

			attachment.setMailId(mailId);

			// Single mail table: attachment belongs directly to this mail.
			attachment.setThreadMessageId(null);

			attachment.setAttachmentType("LOCAL");
			attachment.setFileName(originalFileName);
			attachment.setFileType(contentType);
			attachment.setFileExtension(extension);
			attachment.setFileSize(file.getSize());
			attachment.setFilePath(storedPath);
			attachment.setStorageFileName(storedPath);
			attachment.setFileHash(fileHash);
			attachment.setRepositoryDocumentId(null);
			attachment.setLinkedDocumentId(null);
			attachment.setCreatedAt(createdAt);

			mailAttachmentRepository.save(attachment);

			log.info("Mail attachment saved. Mail ID: {}, File: {}", mailId, originalFileName);

		} catch (Exception e) {

			log.error("Failed to save attachment for mail ID: {}", mailId, e);

			throw new RuntimeException("Failed to save attachment: " + file.getOriginalFilename(), e);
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

	private static final long MAX_ATTACHMENT_SIZE = 100L * 1024 * 1024; // 100 MB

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
		mail.setCorrespondenceLetterNo(request.getCorrespondenceLetterNo());
		mail.setProjectId(request.getProjectId());

		mailRepository.save(mail);

		saveRepositoryDocuments(mail, request.getRepositoryDocumentIds());

		// Save newly uploaded attachments to outgoing storage first.
		if (files != null && !files.isEmpty()) {
			for (MultipartFile file : files) {
				if (file != null && !file.isEmpty()) {
					saveLocalAttachment(mail.getId(), file);
				}
			}
		}

		log.info("Outgoing attachment storage completed for mail ID: {}", mailId);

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

			copyAttachmentsToIncoming(mailId);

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

	private void copyAttachmentsToIncoming(Long mailId) {
		List<MailAttachment> attachments = mailAttachmentRepository.findByMailIdOrderByIdAsc(mailId);

		for (MailAttachment attachment : attachments) {
			if (!"LOCAL".equalsIgnoreCase(attachment.getAttachmentType())) {
				continue;
			}

			String sourcePath = attachment.getFilePath();
			
			

			if (sourcePath == null || sourcePath.isBlank()) {
				continue;
			}

			String incomingPath = mailAttachmentStorageService.copyToIncoming(sourcePath, mailId, LocalDateTime.now());

			log.info("Incoming attachment copy created. Mail ID: {}, Path: {}", mailId, incomingPath);
		}
	}

	private MailRecipient createRecipient(Long mailId, String recipientUserId, RecipientType type) {

		if (recipientUserId == null || recipientUserId.isBlank()) {
			throw new IllegalArgumentException("Recipient user ID is required");
		}

		String normalizedUserId = recipientUserId.trim();

		User user = loginRepository.findByUserId(normalizedUserId)
				.orElseThrow(() -> new IllegalArgumentException("No user found for user ID: " + normalizedUserId));

		if (user.getUserId() == null || user.getUserId().isBlank()) {
			throw new IllegalArgumentException("User ID is missing");
		}

		MailRecipient recipient = new MailRecipient();
		recipient.setMailId(mailId);
		recipient.setUserId(user.getUserId());
		recipient.setRecipientType(type);
		recipient.setDelivered(false);
		recipient.setRead(false);
		recipient.setAcknowledged(false);
		recipient.setReplied(false);

		return recipient;
	}

	private void saveDraftRecipients(Mail mail, List<String> recipientUserIds, RecipientType recipientType) {

		if (recipientUserIds == null || recipientUserIds.isEmpty()) {
			return;
		}

		Set<String> processedUserIds = new HashSet<>();

		for (String recipientUserId : recipientUserIds) {

			if (recipientUserId == null || recipientUserId.isBlank()) {
				continue;
			}

			String normalizedUserId = recipientUserId.trim();

			// Prevent duplicate recipients of the same type.
			if (!processedUserIds.add(normalizedUserId)) {
				continue;
			}

			// Validate that the recipient user exists.
			User recipientUser = loginRepository.findById(normalizedUserId)
					.orElseThrow(() -> new RuntimeException("Recipient user not found: " + normalizedUserId));

			MailRecipient recipient = new MailRecipient();

			recipient.setMailId(mail.getId());
			recipient.setUserId(recipientUser.getUserId());
			recipient.setRecipientType(recipientType);
			recipient.setDelivered(false);
			recipient.setRead(false);

			mailRecipientRepository.save(recipient);

		}
	}

	private void saveRepositoryDocuments(Mail mail, List<Long> repositoryDocumentIds) {

		if (repositoryDocumentIds == null || repositoryDocumentIds.isEmpty()) {

			return;
		}

		for (Long documentId : repositoryDocumentIds) {

			System.out.println("Processing Document ID: " + documentId);

			if (documentId == null) {

				System.out.println("Document ID is NULL - skipping");

				continue;
			}

			DocumentRepository document = documentRepository.findById(documentId)
					.orElseThrow(() -> new RuntimeException("Repository document not found: " + documentId));

			boolean exists = mailRepositoryDocumentRepository.existsByMail_IdAndDocument_Id(mail.getId(),
					document.getId());

			System.out.println("Already exists? " + exists);

			if (exists) {

				System.out.println("Relation already exists - SKIPPING");

				continue;
			}

			MailRepositoryDocument link = new MailRepositoryDocument();

			link.setMail(mail);
			link.setDocument(document);
			link.setCreatedAt(LocalDateTime.now());

			MailRepositoryDocument saved = mailRepositoryDocumentRepository.save(link);

		}
	}

	private static final Pattern FIVE_DIGIT_SEQUENCE = Pattern.compile("\\d{5}");

	/**
	 * Format: ContractId/FromContractorCode/ToContractorCode/00001
	 *
	 * Sequence starts at 00001 for each main contract.
	 */
//	@Transactional
//	 public String generateReferenceId(
//	            String loggedInUserId,
//	            List<String> toEmails) {
//
//	        if (loggedInUserId == null || loggedInUserId.isBlank()) {
//	            throw new IllegalArgumentException(
//	                    "Logged-in user ID is required."
//	            );
//	        }
//
//	        if (toEmails == null || toEmails.isEmpty()) {
//	            throw new IllegalArgumentException(
//	                    "At least one recipient email is required."
//	            );
//	        }
//
//	        // 1. Find sender contractor code through user.contractor_id_fk.
//	        String fromCode = findContractorCodeForUser(loggedInUserId.trim());
//	        // 2. Resolve the recipient contractor.
//	        String recipientContractorId = null;
//	        String toCode = null;
//
//	        for (String email : toEmails) {
//	            if (email == null || email.isBlank()) {
//	                continue;
//	            }
//
//	            Contractor recipient = contractorRepository
//	                    .findByEmail(email.trim())
//	                    .orElseThrow(() -> new IllegalArgumentException(
//	                            "No contractor found for recipient email: "
//	                                    + email.trim()
//	                    ));
//
//	            if (recipient.getContractorId() == null
//	                    || recipient.getContractorId().isBlank()) {
//	                throw new IllegalArgumentException(
//	                        "Recipient contractor ID is missing for: "
//	                                + email.trim()
//	                );
//	            }
//
//	            if (recipient.getContractorShortCode() == null
//	                    || recipient.getContractorShortCode().isBlank()) {
//	                throw new IllegalArgumentException(
//	                        "Recipient contractor code is missing for: "
//	                                + email.trim()
//	                );
//	            }
//
//	            String currentContractorId =
//	                    recipient.getContractorId().trim();
//
//	            String currentCode =
//	                    recipient.getContractorShortCode().trim();
//
//	            if (recipientContractorId == null) {
//	                recipientContractorId = currentContractorId;
//	                toCode = currentCode;
//	            } else if (!recipientContractorId.equals(currentContractorId)) {
//	                throw new IllegalArgumentException(
//	                        "All recipients must belong to the same contractor "
//	                        + "to generate a single reference ID."
//	                );
//	            }
//	        }
//
//	        if (recipientContractorId == null || toCode == null) {
//	            throw new IllegalArgumentException(
//	                    "No valid recipient email was provided."
//	            );
//	        }
//
//	        // 3. Find the contract belonging to the recipient contractor.
//	        List<Contract> contracts =
//	                contractRepository.findContractsByContractorId(
//	                        recipientContractorId
//	                );
//
//	        if (contracts == null || contracts.isEmpty()) {
//	            throw new IllegalArgumentException(
//	                    "No contract found for recipient contractor: "
//	                            + recipientContractorId
//	            );
//	        }
//
//	        if (contracts.size() > 1) {
//	            throw new IllegalArgumentException(
//	                    "Multiple contracts found for recipient contractor: "
//	                            + recipientContractorId
//	                            + ". A contract-selection rule is required."
//	            );
//	        }
//
//	        String contractId = contracts.get(0).getContract_id();
//
//	        if (contractId == null || contractId.isBlank()) {
//	            throw new IllegalArgumentException(
//	                    "Contract ID is missing."
//	            );
//	        }
//
//	        // 4. Find the next sequence for this contract.
//	        String prefix = contractId.trim() + "/";
//	        Pattern pattern = Pattern.compile(
//	                "^" + Pattern.quote(prefix)
//	                        + "[^/]+/[^/]+/(\\d{5})$"
//	        );
//
//	        int maxSequence = 0;
//
//	        List<String> existingReferences =
//	                mailRepository.findByReferenceIdStartingWith(prefix);
//
//	        if (existingReferences != null) {
//	            for (String reference : existingReferences) {
//	                if (reference == null) {
//	                    continue;
//	                }
//
//	                Matcher matcher = pattern.matcher(reference.trim());
//
//	                if (matcher.matches()) {
//	                    int sequence = Integer.parseInt(matcher.group(1));
//	                    maxSequence = Math.max(maxSequence, sequence);
//	                }
//	            }
//	        }
//
//	        int nextSequence = maxSequence + 1;
//
//	        if (nextSequence > 99999) {
//	            throw new IllegalStateException(
//	                    "Reference sequence limit reached for contract: "
//	                            + contractId
//	            );
//	        }
//
//	        return contractId.trim()
//	                + "/" + fromCode
//	                + "/" + toCode
//	                + "/" + String.format("%05d", nextSequence);
//	    }
//	/**
//	 * Resolve the sender contractor code using the logged-in user ID.
//	 */
//	private String findContractorCodeForUser(String userId) {
//
//	    List<com.swr.swrbackend.DTO.Contract> contracts =
//	            contractRepository.findContractsByResponsibleUser(userId);
//
//	    if (contracts == null || contracts.isEmpty()) {
//	        throw new IllegalArgumentException(
//	                "No contract is assigned to this user as HOD or Deputy HOD: "
//	                        + userId
//	        );
//	    }
//
//	    Set<String> codes = contracts.stream()
//	            .map(com.swr.swrbackend.DTO.Contract::getContractor_id_fk)
//	            .filter(Objects::nonNull)
//	            .map(String::trim)
//	            .filter(id -> !id.isBlank())
//	            .map(contractorId -> contractorRepository
//	                    .findByContractorId(contractorId)
//	                    .orElse(null))
//	            .filter(Objects::nonNull)
//	            .map(Contractor::getContractorShortCode)
//	            .filter(Objects::nonNull)
//	            .map(String::trim)
//	            .filter(code -> !code.isBlank())
//	            .collect(Collectors.toCollection(TreeSet::new));
//
//	    if (codes.isEmpty()) {
//	        throw new IllegalArgumentException(
//	                "No contractor code found for user ID: " + userId
//	                        + ". Check the contract's contractor_id_fk "
//	                        + "and contractor_short_code."
//	        );
//	    }
//
//	    if (codes.size() > 1) {
//	        throw new IllegalArgumentException(
//	                "User ID " + userId
//	                        + " is associated with multiple contractor codes: "
//	                        + codes
//	                        + ". An explicit contractor-selection rule is required."
//	        );
//	    }
//
//	    return codes.iterator().next();
//	}
//	/**
//	 * Resolve the recipient contractor code from: 1. Contractor.email, or 2.
//	 * User.emailId -> user's contract mapping -> Contractor.
//	 */
//	private String findContractorCodeForEmail(String email) {
//		if (email == null || email.isBlank()) {
//			throw new IllegalArgumentException("Recipient email cannot be blank.");
//		}
//
//		String normalizedEmail = email.trim();
//
//		// First, check whether the email belongs to an external contractor.
//		Optional<Contractor> contractorOptional = contractorRepository.findByEmail(normalizedEmail);
//
//		if (contractorOptional.isPresent()) {
//			Contractor contractor = contractorOptional.get();
//			String code = contractor.getContractorShortCode();
//
//			if (code == null || code.isBlank()) {
//				throw new IllegalArgumentException("Contractor code is missing for email: " + normalizedEmail);
//			}
//
//			return code.trim();
//		}
//
//		// Otherwise, resolve an internal user.
//		List<User> users = loginRepository.findByEmailId(normalizedEmail);
//
//		if (users == null || users.isEmpty()) {
//			throw new IllegalArgumentException("No user or contractor found for email: " + normalizedEmail);
//		}
//
//		User user = users.get(0);
//
//		if (user.getUserId() == null || user.getUserId().isBlank()) {
//			throw new IllegalArgumentException("User ID is missing for email: " + normalizedEmail);
//		}
//
//		return findContractorCodeForUser(user.getUserId());
//	}
//
//	/**
//	 * Load the contractor associated with a contractor ID.
//	 */
//	private Contractor findContractorById(String contractorId) {
//		return contractorRepository.findByContractorId(contractorId).orElse(null);
//	}
//	@Override
//	@Transactional
//	public String generateReferenceId(String contractShortName, String senderUserId) {
//
//		if (contractShortName == null || contractShortName.isBlank()) {
//			throw new IllegalArgumentException("Contract short name is required");
//		}
//
//		if (senderUserId == null || senderUserId.isBlank()) {
//			throw new IllegalArgumentException("Sender user ID is required");
//		}
//
//		Contract contract = contractRepository.findByContractShortName(contractShortName.trim())
//				.orElseThrow(() -> new IllegalArgumentException("Contract not found: " + contractShortName));
//
//		String contractId = contract.getContract_id();
//
//		String contractorCode = contractRepository.findContractorShortCodeByContractId(contractId).orElseThrow(
//				() -> new IllegalArgumentException("Contractor code not found for contract: " + contractId));
//
//		long nextNumber = mailRepository.countByContractShortName(contractShortName.trim()) + 1;
//
//		return String.format("%s/%s/%s/%05d", contractId, contractorCode, contractorCode, nextNumber);
//	}

	private String resolveReferenceId(String existingReferenceId, String requestedReferenceId, String contractId,
			String contractShortName, String senderUserId, List<String> toUserIds) {

		// Keep the reference ID already saved in the database.
		if (existingReferenceId != null && !existingReferenceId.isBlank()) {
			return existingReferenceId.trim();
		}

		// Use the reference ID supplied by the frontend, if available.
		if (requestedReferenceId != null && !requestedReferenceId.isBlank()) {
			return requestedReferenceId.trim();
		}

		// A reference ID cannot be generated until these fields are available.
		if (contractId == null || contractId.isBlank() || contractShortName == null || contractShortName.isBlank()
				|| senderUserId == null || senderUserId.isBlank() || toUserIds == null) {
			return null;
		}

		String firstRecipientUserId = toUserIds.stream().filter(id -> id != null && !id.isBlank()).map(String::trim)
				.findFirst().orElse(null);

		if (firstRecipientUserId == null) {
			return null;
		}

		return generateReferenceId(contractShortName, contractId, senderUserId, firstRecipientUserId);
	}

	private String resolveDraftReferenceId(String existingReferenceId, String requestedReferenceId, String contractId,
			String contractShortName, String senderUserId, List<String> toUserIds) {

		// 1. Preserve an existing reference ID.
		if (existingReferenceId != null && !existingReferenceId.isBlank()) {
			return existingReferenceId.trim();
		}

		// 2. Use a reference ID already supplied by the frontend.
		if (requestedReferenceId != null && !requestedReferenceId.isBlank()) {
			return requestedReferenceId.trim();
		}

		// 3. Draft may be incomplete. Generate later when details are available.
		if (contractId == null || contractId.isBlank() || contractShortName == null || contractShortName.isBlank()
				|| senderUserId == null || senderUserId.isBlank() || toUserIds == null) {
			return null;
		}

		// 4. Find the first valid TO recipient.
		String recipientUserId = toUserIds.stream().filter(id -> id != null && !id.isBlank()).map(String::trim)
				.findFirst().orElse(null);

		if (recipientUserId == null) {
			return null;
		}

		// 5. Generate the reference ID.
		return generateReferenceId(contractShortName, contractId, senderUserId, recipientUserId);
	}

	@Transactional
	public String generateReferenceId(String contractShortName, String contractId, String senderUserId,
			String recipientUserId) {

		if (contractShortName == null || contractShortName.isBlank()) {
			throw new IllegalArgumentException("Contract short name is required");
		}

		if (senderUserId == null || senderUserId.isBlank()) {
			throw new IllegalArgumentException("Sender user ID is required");
		}

		// Resolve the contract using the supplied contract ID or short name
		Contract contract;

		if (contractId != null && !contractId.isBlank()) {
			contract = contractRepository.findContractById(contractId.trim());

			if (contract == null) {
				throw new IllegalArgumentException("Contract not found: " + contractId);
			}
		} else {
			contract = contractRepository.findByContractShortName(contractShortName.trim())
					.orElseThrow(() -> new IllegalArgumentException("Contract not found: " + contractShortName));
		}

		String resolvedContractId = contract.getContract_id();
		String resolvedContractShortName = contract.getContract_short_name();

		if (resolvedContractShortName == null || resolvedContractShortName.isBlank()) {
			throw new IllegalArgumentException("Contract short name not found: " + resolvedContractId);
		}

		// Generate contractor codes based on the available user IDs
		String fromCode;
		String toCode;

		if (recipientUserId != null && !recipientUserId.isBlank()) {

			fromCode = contractRepository
					.findContractorShortCodeByUserAndContract(senderUserId.trim(), resolvedContractId)
					.orElseThrow(() -> new IllegalArgumentException(
							"Sender contractor code not found for user: " + senderUserId));

			toCode = contractRepository
					.findContractorShortCodeByUserAndContract(recipientUserId.trim(), resolvedContractId)
					.orElseThrow(() -> new IllegalArgumentException(
							"Recipient contractor code not found for user: " + recipientUserId));

		} else {
			// Fallback when the recipient user ID is not available
			String contractorCode = contractRepository.findContractorShortCodeByContractId(resolvedContractId)
					.orElseThrow(() -> new IllegalArgumentException(
							"Contractor code not found for contract: " + resolvedContractId));

			fromCode = contractorCode;
			toCode = contractorCode;
		}

		// Get the next reference number
		Long maxNumber = mailRepository.findMaxReferenceNumberByContractShortName(resolvedContractShortName);

		long nextNumber = (maxNumber != null ? maxNumber : 0L) + 1;

		return String.format("%s/%s/%s/%05d", resolvedContractId, fromCode, toCode, nextNumber);
	}

	@Override
	public List<SentMailDTO> getSentMails(String userId) {

		if (userId == null || userId.trim().isEmpty()) {
			throw new RuntimeException("User session expired");
		}

		List<Mail> mails = mailRepository.findBySenderIdAndStatusOrderByCreatedAtDesc(userId, MailStatus.SENT);

		return mails.stream().map(mail -> {

			SentMailDTO dto = new SentMailDTO();

			dto.setId(mail.getId());
			dto.setSubject(mail.getSubject());
			dto.setBody(mail.getBody());
			dto.setReferenceId(mail.getReferenceId());
			dto.setCategory(mail.getCategory());
			dto.setRequiredResponse(mail.getRequiredResponse());
			dto.setPriority(mail.getPriority());

			dto.setStatus(mail.getStatus() != null ? mail.getStatus().name() : null);

			// Sender
			dto.setSenderUserId(mail.getSenderId());

			// Dates
			dto.setCreatedAt(mail.getCreatedAt() != null ? mail.getCreatedAt().toString() : null);

			dto.setSentAt(mail.getSentAt() != null ? mail.getSentAt().toString() : null);

			dto.setTargetResponseDate(
					mail.getTargetResponseDate() != null ? mail.getTargetResponseDate().toString() : null);

			dto.setCorrespondenceLetterNo(mail.getCorrespondenceLetterNo());

			dto.setThreadId(mail.getThreadId());
			dto.setParentMailId(mail.getParentMailId());
			dto.setMailAction(mail.getMailAction());

			// =========================================
			// PROJECT AND CONTRACT DETAILS
			// =========================================

			dto.setContractId(mail.getContractId());
			dto.setContractShortName(mail.getContractShortName());
			dto.setProjectId(mail.getProjectId());

			// Fallback: retrieve missing project information from contract
			if (mail.getContractId() != null && !mail.getContractId().isBlank()) {

				Contract contract = contractRepository.findByContractId(mail.getContractId().trim()).orElse(null);

				if (contract != null) {

					if (dto.getContractShortName() == null || dto.getContractShortName().isBlank()) {

						dto.setContractShortName(contract.getContract_short_name());
					}

					if (dto.getProjectId() == null || dto.getProjectId().isBlank()) {

						dto.setProjectId(contract.getProject_id_fk());
					}
				}
			}

			// =========================================
			// RECIPIENT USER IDS
			// =========================================

			List<String> toUserIds = new ArrayList<>();
			List<String> ccUserIds = new ArrayList<>();
			List<String> bccUserIds = new ArrayList<>();

			List<MailRecipient> recipients = mailRecipientRepository.findByMailId(mail.getId());

			if (recipients != null) {

				for (MailRecipient recipient : recipients) {

					if (recipient == null || recipient.getUserId() == null || recipient.getRecipientType() == null) {
						continue;
					}

					String recipientUserId = recipient.getUserId();

					switch (recipient.getRecipientType()) {

					case TO:
						toUserIds.add(recipientUserId);
						break;

					case CC:
						ccUserIds.add(recipientUserId);
						break;

					case BCC:
						bccUserIds.add(recipientUserId);
						break;

					default:
						break;
					}
				}
			}

			dto.setToUserIds(toUserIds);
			dto.setCcUserIds(ccUserIds);
			dto.setBccUserIds(bccUserIds);

			List<MailThreadMessageDTO> threadMessages = getThreadMessages(mail.getId());

			dto.setMessages(threadMessages);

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

		String normalizedUserId = userId.trim();

		// Validate logged-in user
		loginRepository.findById(normalizedUserId)
				.orElseThrow(() -> new RuntimeException("User not found: " + normalizedUserId));

		// Fetch inbox recipient records using logged-in user ID
		List<MailRecipient> recipients = mailRecipientRepository.findByUserIdOrderByMailIdDesc(normalizedUserId);

		List<InboxMailDTO> result = new ArrayList<>();

		for (MailRecipient recipient : recipients) {

			if (recipient == null || recipient.getMailId() == null) {
				continue;
			}

			// Fetch associated mail
			Mail mail = mailRepository.findById(recipient.getMailId()).orElse(null);

			if (mail == null) {
				continue;
			}

			// Do not display deleted mails
			if (Boolean.TRUE.equals(mail.getDeleted()) || Boolean.TRUE.equals(recipient.getDeleted())) {
				continue;
			}

			// Do not display drafts in inbox
			if (Boolean.TRUE.equals(mail.getDraft())) {
				continue;
			}

			// -------------------------------------------------
			// 1. FETCH SENDER NAME USING SENDER USER ID
			// -------------------------------------------------

			String senderName = null;
			String senderId = mail.getSenderId();

			if (senderId != null && !senderId.isBlank()) {

				User sender = loginRepository.findById(senderId.trim()).orElse(null);

				if (sender != null) {
					senderName = sender.getUserName();
				}

				if (senderName == null || senderName.isBlank()) {
					senderName = senderId;
				}
			}

			// -------------------------------------------------
			// 2. FETCH ALL RECIPIENTS OF THIS MAIL
			// TO, CC AND BCC
			// -------------------------------------------------

			List<MailRecipient> allMailRecipients = mailRecipientRepository.findByMailId(mail.getId());

			List<MailRecipientInfoDTO> recipientInfoList = new ArrayList<>();

			if (allMailRecipients != null) {

				for (MailRecipient mailRecipient : allMailRecipients) {

					if (mailRecipient == null || mailRecipient.getUserId() == null
							|| mailRecipient.getUserId().isBlank()) {
						continue;
					}

					// Fetch recipient user details using user ID
					String recipientUserId = mailRecipient.getUserId().trim();

					User recipientUser = loginRepository.findById(recipientUserId).orElse(null);

					String recipientUserName = recipientUser != null ? recipientUser.getUserName() : recipientUserId;

					if (recipientUserName == null || recipientUserName.isBlank()) {
						recipientUserName = recipientUserId;
					}

					// Add recipient information
					recipientInfoList
							.add(MailRecipientInfoDTO.builder().userId(recipientUserId).userName(recipientUserName)
									.recipientType(mailRecipient.getRecipientType() != null
											? mailRecipient.getRecipientType().name()
											: null)
									.build());
				}
			}

			// -------------------------------------------------
			// 3. FETCH ATTACHMENTS
			// -------------------------------------------------

			List<MailAttachmentDTO> attachments = new ArrayList<>();

			List<MailAttachment> attachmentEntities = mailAttachmentRepository.findByMailId(mail.getId());

			if (attachmentEntities != null) {

				for (MailAttachment attachment : attachmentEntities) {

					if (attachment == null) {
						continue;
					}

					MailAttachmentDTO attachmentDTO = MailAttachmentDTO.builder().id(attachment.getId())
							.attachmentType(attachment.getAttachmentType()).fileName(attachment.getFileName())
							.fileType(attachment.getFileType()).fileExtension(attachment.getFileExtension())
							.fileSize(attachment.getFileSize()).filePath(attachment.getFilePath())
							.storageFileName(attachment.getStorageFileName()).fileHash(attachment.getFileHash())
							.createdAt(attachment.getCreatedAt()).build();

					attachments.add(attachmentDTO);
				}
			}

			// -------------------------------------------------
			// 4. FETCH TAGS
			// -------------------------------------------------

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

			// -------------------------------------------------
			// 5. GET PROJECT AND CONTRACT DETAILS FROM MAIL
			// -------------------------------------------------

			String projectId = mail.getProjectId();
			String contractId = mail.getContractId();
			String contractShortName = mail.getContractShortName();
			String contractName = contractShortName;

			// -------------------------------------------------
			// 6. BUILD INBOX RESPONSE
			// -------------------------------------------------

			InboxMailDTO dto = InboxMailDTO.builder()

					// Recipient record information
					.id(recipient.getId()).mailId(recipient.getMailId()).userId(recipient.getUserId())

					.recipientType(recipient.getRecipientType() != null ? recipient.getRecipientType().name() : null)

					.delivered(Boolean.TRUE.equals(recipient.getDelivered()))
					.read(Boolean.TRUE.equals(recipient.getRead())).readAt(recipient.getReadAt())

					.acknowledged(Boolean.TRUE.equals(recipient.getAcknowledged()))
					.acknowledgedAt(recipient.getAcknowledgedAt())

					.replied(Boolean.TRUE.equals(recipient.getReplied())).repliedAt(recipient.getRepliedAt())

					// All recipients: TO, CC and BCC
					.recipients(recipientInfoList)

					// Thread information
					.parentMailId(mail.getParentMailId())
					.threadId(mail.getThreadId() != null ? mail.getThreadId() : mail.getId())

					// Project and contract information
					.projectId(projectId).contractId(contractId).contractShortName(contractShortName)
					.contractName(contractName)

					// Mail information
					.subject(mail.getSubject()).body(mail.getBody()).referenceId(mail.getReferenceId())

					// Sender information
					.senderId(mail.getSenderId()).senderName(senderName)

					.correspondenceLetterNo(mail.getCorrespondenceLetterNo()).createdAt(mail.getCreatedAt())
					.sentAt(mail.getSentAt())

					// Mail status
					.starred(Boolean.TRUE.equals(mail.getStarred())).draft(Boolean.TRUE.equals(mail.getDraft()))
					.archived(Boolean.TRUE.equals(mail.getArchived())).deleted(Boolean.TRUE.equals(mail.getDeleted()))

					// Category
					.category(mail.getCategory())

					// Response information
					.targetResponseDate(mail.getTargetResponseDate())
					.requiredResponse(Boolean.TRUE.equals(mail.getRequiredResponse()))

					// Priority
					.priority(mail.getPriority() != null ? mail.getPriority().name() : null)

					// Tags and attachments
					.tags(tags).attachments(attachments)

					.build();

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
		// Sender ID and username
		String senderId = mail.getSenderId();
		dto.setSenderId(senderId);
		dto.setSenderName(getUserNameById(senderId));

		dto.setStatus(mail.getStatus() != null ? mail.getStatus().name() : null);

		dto.setDraft(mail.getDraft());
		dto.setStarred(mail.getStarred());
		dto.setArchived(mail.getArchived());
		dto.setDeleted(mail.getDeleted());

		dto.setCreatedAt(mail.getCreatedAt());
		dto.setSentAt(mail.getSentAt());

		dto.setReferenceId(mail.getReferenceId());
		dto.setCategory(mail.getCategory());
		dto.setCorrespondenceLetterNo(mail.getCorrespondenceLetterNo());

		dto.setProjectId(mail.getProjectId());
		dto.setContractId(mail.getContractId());
		dto.setContractShortName(mail.getContractShortName());

		// Fallback if the short name was not stored
		if (mail.getContractId() != null && !mail.getContractId().isBlank()) {
			Contract contract = contractRepository.findContractById(mail.getContractId());

			if (contract != null) {
				if (dto.getContractShortName() == null || dto.getContractShortName().isBlank()) {
					dto.setContractShortName(contract.getContract_short_name());
				}

				if (dto.getProjectId() == null || dto.getProjectId().isBlank()) {
					dto.setProjectId(contract.getProject_id_fk());
				}
			}
		}

		dto.setRequiredResponse(mail.getRequiredResponse());
		dto.setTargetResponseDate(mail.getTargetResponseDate());

		dto.setPriority(mail.getPriority() != null ? mail.getPriority().name() : null);

		// =====================================================
		// RECIPIENTS - TO / CC / BCC
		// =====================================================
		List<MailRecipient> recipients = mailRecipientRepository.findByMailId(mailId);

		for (MailRecipient recipient : recipients) {

			String recipientUserId = recipient.getUserId();
			String recipientUserName = getUserNameById(recipientUserId);

			if (recipient.getRecipientType() == RecipientType.TO) {
				dto.getToUserIds().add(recipientUserId);
				dto.getToUserNames().add(recipientUserName);

			} else if (recipient.getRecipientType() == RecipientType.CC) {

				dto.getCcUserIds().add(recipientUserId);
				dto.getCcUserNames().add(recipientUserName);

			} else if (recipient.getRecipientType() == RecipientType.BCC) {

				dto.getBccUserIds().add(recipientUserId);
				dto.getBccUserNames().add(recipientUserName);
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

		List<MailRepositoryDocument> repositoryLinks = mailRepositoryDocumentRepository.findByMailId(mailId);

		for (MailRepositoryDocument link : repositoryLinks) {

			if (link == null) {
				continue;
			}

			DocumentRepository document = link.getDocument();

			if (document == null) {
				continue;
			}

			MailRepositoryDocumentDTO documentDTO = new MailRepositoryDocumentDTO();

			documentDTO.setId(link.getId());

			documentDTO.setDocumentId(document.getId());

			documentDTO.setDocumentName(document.getDocumentName());

			documentDTO.setFileName(document.getFileName());

			documentDTO.setFilePath(document.getFilePath());

			documentDTO.setCategory(document.getCategory());

			repositoryDocumentDTOs.add(documentDTO);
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

	}

	@Override
	@Transactional
	public void markAsUnread(Long mailId, String userId) {
		updateReadStatus(mailId, userId, false);
	}

	private void updateReadStatus(Long mailId, String userId, boolean read) {

		if (mailId == null) {
			throw new IllegalArgumentException("Mail ID is required");
		}

		if (userId == null || userId.isBlank()) {
			throw new IllegalArgumentException("User ID is required");
		}

		MailRecipient recipient = mailRecipientRepository.findByMailIdAndUserId(mailId, userId.trim())
				.orElseThrow(() -> new RuntimeException("Mail recipient not found for mail ID: " + mailId));

		recipient.setRead(read);
		recipient.setReadAt(read ? LocalDateTime.now() : null);

		mailRecipientRepository.save(recipient);

		log.info("Mail read status updated. Mail ID: {}, User ID: {}, Read: {}", mailId, userId, read);
	}

	@Override
	public MailActionResponse reply(Long mailId, MailActionRequest request, String loggedInUserId) throws Exception {

		return reply(mailId, request, loggedInUserId, java.util.Collections.emptyList());
	}

	@Override
	public MailActionResponse replyAll(Long mailId, MailActionRequest request, String loggedInUserId) throws Exception {

		return replyAll(mailId, request, loggedInUserId, java.util.Collections.emptyList());
	}

//	@Override
//	@Transactional
//	public MailActionResponse reply(
//			Long mailId,
//			MailActionRequest request,
//			String loggedInUserId,
//			List<MultipartFile> files) throws Exception {
//
//		// ============================================================
//		// VALIDATE REQUEST
//		// ============================================================
//
//		if (loggedInUserId == null || loggedInUserId.isBlank()) {
//			throw new RuntimeException("User session expired");
//		}
//
//		if (request == null) {
//			throw new RuntimeException("Reply request is required");
//		}
//
//		// ============================================================
//		// LOAD THE MAIL BEING REPLIED TO
//		// ============================================================
//
//		Mail repliedToMail = mailRepository.findById(mailId)
//				.orElseThrow(() ->
//						new RuntimeException("Mail not found: " + mailId));
//
//		// ============================================================
//		// DETERMINE ROOT THREAD
//		// ============================================================
//
//		Mail rootMail = getThreadRoot(mailId);
//		Long threadId = rootMail.getId();
//
//		if (rootMail.getThreadId() == null) {
//			rootMail.setThreadId(threadId);
//			mailRepository.save(rootMail);
//		}
//
//		// ============================================================
//		// FIND AND VALIDATE TO RECIPIENTS
//		// ============================================================
//
//		List<String> toUserIds = request.getToUserIds() != null
//				? new ArrayList<>(request.getToUserIds())
//				: new ArrayList<>();
//
//		toUserIds.removeIf(userId ->
//				userId == null || userId.isBlank());
//
//		// Fallback to the original sender if TO recipients are missing
//		if (toUserIds.isEmpty()) {
//			String originalSenderId = repliedToMail.getSenderId();
//
//			if (originalSenderId == null || originalSenderId.isBlank()) {
//				throw new RuntimeException(
//						"Original sender user ID is not available");
//			}
//
//			// Do not send the reply to yourself
//			if (!originalSenderId.equals(loggedInUserId)) {
//				toUserIds.add(originalSenderId);
//			}
//		}
//
//		if (toUserIds.isEmpty()) {
//			throw new RuntimeException(
//					"At least one TO recipient user ID is required");
//		}
//
//		// ============================================================
//		// CC RECIPIENTS
//		// ============================================================
//
//		List<String> ccUserIds = request.getCcUserIds() != null
//				? new ArrayList<>(request.getCcUserIds())
//				: new ArrayList<>();
//
//		ccUserIds.removeIf(userId ->
//				userId == null || userId.isBlank());
//
//		// ============================================================
//		// BCC RECIPIENTS
//		// ============================================================
//
//		List<String> bccUserIds = request.getBccUserIds() != null
//				? new ArrayList<>(request.getBccUserIds())
//				: new ArrayList<>();
//
//		bccUserIds.removeIf(userId ->
//				userId == null || userId.isBlank());
//
//		// ============================================================
//		// VALIDATE CONTRACT
//		// ============================================================
//
//		String contractId = request.getContractId();
//
//		if (contractId == null || contractId.isBlank()) {
//			throw new RuntimeException("Contract ID is required");
//		}
//
//		// ============================================================
//		// SUBJECT
//		// ============================================================
//
//		String subject = buildReplySubject(repliedToMail.getSubject());
//
//		// ============================================================
//		// BODY
//		// ============================================================
//
//		String body = request.getBody() != null
//				? request.getBody()
//				: "";
//
//		if (body.isBlank()) {
//			throw new RuntimeException("Reply body is required");
//		}
//
//		// ============================================================
//		// CREATE REPLY MAIL
//		// ============================================================
//
//		Mail newMail = createNewMail(
//				repliedToMail,
//				loggedInUserId,
//				subject,
//				body,
//				MailAction.REPLY,
//				contractId,
//				toUserIds
//		);
//
//		// ============================================================
//		// SET PARENT MAIL AND THREAD
//		// ============================================================
//
//		newMail.setParentMailId(repliedToMail.getId());
//		newMail.setThreadId(threadId);
//
//		// ============================================================
//		// SAVE REPLY MAIL
//		// ============================================================
//
//		Mail savedMail = mailRepository.save(newMail);
//
//		if (savedMail.getId() == null) {
//			throw new RuntimeException(
//					"Reply mail was saved but its ID was not generated");
//		}
//
//		log.info(
//				"Reply mail saved. Mail ID: {}, Reference ID: {}",
//				savedMail.getId(),
//				savedMail.getReferenceId()
//		);
//
//		// ============================================================
//		// SAVE UPLOADED ATTACHMENTS
//		// ============================================================
//
//		if (files != null && !files.isEmpty()) {
//			for (MultipartFile file : files) {
//				if (file != null && !file.isEmpty()) {
//					saveLocalAttachment(savedMail.getId(), file);
//				}
//			}
//		}
//
//		// ============================================================
//		// SAVE RECIPIENTS
//		// ============================================================
//
//		saveRecipients(
//				savedMail.getId(),
//				toUserIds,
//				ccUserIds,
//				bccUserIds
//		);
//
//		// ============================================================
//		// SEND EMAIL WITH SAVED ATTACHMENTS
//		// ============================================================
//
//		List<MailAttachment> attachments =
//				mailAttachmentRepository
//						.findByMailIdOrderByIdAsc(savedMail.getId());
//
//		emailSenderService.sendMail(
//				toUserIds,
//				ccUserIds,
//				bccUserIds,
//				subject,
//				body,
//				attachments,
//				repliedToMail.getCategory(),
//				Boolean.FALSE,
//				null,
//				repliedToMail.getPriority(),
//				new ArrayList<String>()
//		);
//
//		// ============================================================
//		// MARK ORIGINAL MAIL AS REPLIED
//		// ============================================================
//
//		markOriginalAsReplied(
//				repliedToMail.getId(),
//				loggedInUserId
//		);
//
//		// ============================================================
//		// RESPONSE
//		// ============================================================
//
//		return buildResponse(
//				savedMail,
//				toUserIds,
//				ccUserIds,
//				bccUserIds,
//				"Reply sent successfully"
//		);
//	}

	@Override
	@Transactional
	public MailActionResponse reply(Long mailId, MailActionRequest request, String loggedInUserId,
			List<MultipartFile> files) throws Exception {

		if (loggedInUserId == null || loggedInUserId.isBlank()) {
			throw new RuntimeException("User session expired");
		}

		if (mailId == null || request == null) {
			throw new RuntimeException("Mail ID and reply request are required");
		}

		Mail originalMail = mailRepository.findById(mailId)
				.orElseThrow(() -> new RuntimeException("Mail not found: " + mailId));

		Mail rootMail = getThreadRoot(mailId);
		Long threadId = rootMail.getId();

		if (rootMail.getThreadId() == null) {
			rootMail.setThreadId(threadId);
			mailRepository.save(rootMail);
		}

		List<String> toUserIds = cleanUserIds(request.getToUserIds());
		List<String> ccUserIds = cleanUserIds(request.getCcUserIds());
		List<String> bccUserIds = cleanUserIds(request.getBccUserIds());

		// If TO is empty, reply to the sender of the selected mail.
		if (toUserIds.isEmpty()) {
			String originalSenderId = originalMail.getSenderId();

			if (originalSenderId != null && !originalSenderId.isBlank() && !originalSenderId.equals(loggedInUserId)) {
				toUserIds.add(originalSenderId);
			}
		}

		if (toUserIds.isEmpty()) {
			throw new RuntimeException("At least one TO recipient is required");
		}

		validateRecipientUserIds(toUserIds);
		validateRecipientUserIds(ccUserIds);
		validateRecipientUserIds(bccUserIds);

		String subject = request.getSubject();

		if (subject == null || subject.isBlank()) {
			subject = buildReplySubject(originalMail.getSubject());
		}

		String body = request.getBody();

		if (body == null || body.isBlank()) {
			throw new RuntimeException("Reply body is required");
		}

		// Use request contract ID when supplied; otherwise inherit from original.
		String contractId = hasText(request.getContractId()) ? request.getContractId().trim()
				: originalMail.getContractId();

		Mail newMail = createNewMail(originalMail, loggedInUserId, subject, body, MailAction.REPLY, contractId,
				toUserIds);

		// Copy project and correspondence information to the new mail.
		copyMailContext(originalMail, newMail, request);

		newMail.setParentMailId(originalMail.getId());
		newMail.setThreadId(threadId);

		Mail savedMail = mailRepository.save(newMail);

		if (savedMail.getId() == null) {
			throw new RuntimeException("Reply mail ID was not generated");
		}

		saveRecipients(savedMail.getId(), toUserIds, ccUserIds, bccUserIds);

		// Save newly uploaded attachments against this mail ID.
		if (files != null) {
			for (MultipartFile file : files) {
				if (file != null && !file.isEmpty()) {
					saveLocalAttachment(savedMail.getId(), file);
				}
			}
		}

		// Keep correspondence metadata updated on the root mail.
//	    updateCorrespondenceData(rootMail, request, threadId);

		markOriginalAsReplied(originalMail.getId(), loggedInUserId);

		return buildResponse(savedMail, toUserIds, ccUserIds, bccUserIds, "Reply sent successfully");
	}

	@Transactional
	private void saveThreadMessageAttachment(Long threadMessageId, Long mailId, MultipartFile file) {

		if (threadMessageId == null) {
			throw new IllegalArgumentException("Thread message ID is required");
		}

		if (mailId == null) {
			throw new IllegalArgumentException("Mail ID is required");
		}

		if (file == null || file.isEmpty()) {
			return;
		}

		MailThreadMessage threadMessage = mailThreadMessageRepository.findById(threadMessageId)
				.orElseThrow(() -> new RuntimeException("Thread message not found: " + threadMessageId));

		if (!mailId.equals(threadMessage.getMailId())) {
			throw new RuntimeException("Thread message does not belong to mail: " + mailId);
		}

		saveLocalAttachment(mailId, file);
	}

	private List<String> cleanUserIds(List<String> userIds) {

		if (userIds == null || userIds.isEmpty()) {
			return new ArrayList<>();
		}

		return userIds.stream().filter(userId -> userId != null && !userId.trim().isEmpty()).map(String::trim)
				.distinct().collect(Collectors.toCollection(ArrayList::new));
	}

	private void validateRecipientUserIds(List<String> userIds) {

		if (userIds == null || userIds.isEmpty()) {
			return;
		}

		for (String userId : userIds) {

			loginRepository.findById(userId)
					.orElseThrow(() -> new RuntimeException("Recipient user not found: " + userId));
		}
	}

	private Mail updateCorrespondenceData(Mail mail, MailActionRequest request, Long threadId) {

		if (mail == null || request == null) {
			throw new IllegalArgumentException("Mail and request are required");
		}

		// Preserve the existing root thread ID
		if (mail.getThreadId() == null) {
			mail.setThreadId(threadId);
		}

		// Correspondence letter number
		if (request.getCorrespondenceLetterNo() != null) {
			mail.setCorrespondenceLetterNo(request.getCorrespondenceLetterNo().trim());
		}

		// Category
		if (request.getCategory() != null) {
			mail.setCategory(request.getCategory().trim());
		}

		// Project
		if (request.getProjectId() != null) {
			mail.setProjectId(request.getProjectId());
		}

		// Contract
		if (request.getContractId() != null) {
			mail.setContractId(request.getContractId());
		}

		if (request.getContractShortName() != null) {
			mail.setContractShortName(request.getContractShortName());
		}

		// Priority
		if (request.getPriority() != null && !request.getPriority().isBlank()) {

			mail.setPriority(MailPriority.valueOf(request.getPriority().trim().toUpperCase()));
		}

		// Response requirement
		if (request.getRequiredResponse() != null) {
			mail.setRequiredResponse(request.getRequiredResponse());
		}

		// Target response date
		if (request.getTargetResponseDate() != null || Boolean.FALSE.equals(request.getRequiredResponse())) {

			mail.setTargetResponseDate(request.getTargetResponseDate());
		}

		return mailRepository.save(mail);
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

	@Transactional
	public List<MailThreadMessageDTO> getThreadMessages(Long mailId) {

		if (mailId == null) {
			throw new RuntimeException("Mail ID is required");
		}

		Mail rootMail = getThreadRoot(mailId);
		Long rootId = rootMail.getId();

		// Ensure the original mail also has the root thread ID.
		if (rootMail.getThreadId() == null) {
			rootMail.setThreadId(rootId);
			mailRepository.save(rootMail);
		}

		// Fetch every original/reply/reply-all/forward from the mail table.
		List<Mail> messages = mailRepository.findByThreadIdOrderBySentAtAsc(rootId);

		// Include the root if it was not returned by the repository query.
		boolean rootExists = messages.stream().anyMatch(mail -> mail.getId().equals(rootId));

		if (!rootExists) {
			messages.add(rootMail);
		}

		return messages.stream().distinct()
				.sorted(Comparator.comparing(Mail::getSentAt, Comparator.nullsLast(Comparator.naturalOrder())))
				.map(this::convertMailToThreadMessageDTO).collect(Collectors.toList());
	}

	private MailThreadMessageDTO convertMailToThreadMessageDTO(Mail mail) {

		MailThreadMessageDTO dto = new MailThreadMessageDTO();

		dto.setId(mail.getId());
		dto.setMailId(mail.getId());
		dto.setThreadId(mail.getThreadId());
		dto.setParentMessageId(mail.getParentMailId());
		dto.setSenderId(mail.getSenderId());

		dto.setSubject(mail.getSubject());
		dto.setBody(mail.getBody());

		dto.setAction(mail.getMailAction() != null ? mail.getMailAction().name()
				: (mail.getParentMailId() == null ? "ORIGINAL" : null));

		dto.setSentAt(mail.getSentAt());

		// Resolve sender name using user ID.
		if (mail.getSenderId() != null) {
			loginRepository.findById(mail.getSenderId()).ifPresent(user -> dto.setSenderName(user.getUserName()));
		}

		// Get recipients from the existing mail_recipient table.
		List<MailRecipient> recipients = mailRecipientRepository.findByMailId(mail.getId());

		dto.setToUserIds(recipients.stream()
				.filter(r -> r.getRecipientType() != null && "TO".equalsIgnoreCase(r.getRecipientType().toString()))
				.map(MailRecipient::getUserId).filter(Objects::nonNull).collect(Collectors.toList()));

		dto.setCcUserIds(recipients.stream()
				.filter(r -> r.getRecipientType() != null && "CC".equalsIgnoreCase(r.getRecipientType().toString()))
				.map(MailRecipient::getUserId).filter(Objects::nonNull).collect(Collectors.toList()));

		dto.setBccUserIds(recipients.stream()
				.filter(r -> r.getRecipientType() != null && "BCC".equalsIgnoreCase(r.getRecipientType().toString()))
				.map(MailRecipient::getUserId).filter(Objects::nonNull).collect(Collectors.toList()));

		// Get attachments from the existing mail_attachment table.
		List<MailAttachment> attachments = mailAttachmentRepository.findByMailIdOrderByIdAsc(mail.getId());

		dto.setAttachments(attachments.stream().map(attachment -> {
			MailAttachmentDTO attachmentDTO = new MailAttachmentDTO();

			attachmentDTO.setId(attachment.getId());
			attachmentDTO.setFileName(attachment.getFileName());
			attachmentDTO.setFilePath(attachment.getFilePath());

			return attachmentDTO;
		}).collect(Collectors.toList()));

		return dto;
	}

	private void copyMailContext(Mail originalMail, Mail newMail, MailActionRequest request) {

		if (originalMail == null || newMail == null || request == null) {
			throw new IllegalArgumentException("Original mail, new mail and request are required.");
		}

		// Project
		newMail.setProjectId(
				hasText(request.getProjectId()) ? request.getProjectId().trim() : originalMail.getProjectId());

		// Contract
		newMail.setContractId(
				hasText(request.getContractId()) ? request.getContractId().trim() : originalMail.getContractId());

		// Contract short name
		newMail.setContractShortName(hasText(request.getContractShortName()) ? request.getContractShortName().trim()
				: originalMail.getContractShortName());

		// Correspondence letter number
		if (request.getCorrespondenceLetterNo() != null) {
			newMail.setCorrespondenceLetterNo(request.getCorrespondenceLetterNo().trim());
		} else {
			newMail.setCorrespondenceLetterNo(originalMail.getCorrespondenceLetterNo());
		}

		// Category
		newMail.setCategory(hasText(request.getCategory()) ? request.getCategory().trim() : originalMail.getCategory());

		// Priority
		if (request.getPriority() != null && !request.getPriority().isBlank()) {
			newMail.setPriority(MailPriority.valueOf(request.getPriority().trim().toUpperCase()));
		} else {
			newMail.setPriority(originalMail.getPriority());
		}

		// Required response
		Boolean requiredResponse = request.getRequiredResponse() != null ? request.getRequiredResponse()
				: originalMail.getRequiredResponse();

		newMail.setRequiredResponse(requiredResponse);

		// Target response date
		if (Boolean.TRUE.equals(requiredResponse)) {
			newMail.setTargetResponseDate(request.getTargetResponseDate() != null ? request.getTargetResponseDate()
					: originalMail.getTargetResponseDate());
		} else {
			newMail.setTargetResponseDate(null);
		}

		log.info(
				"New reply metadata: originalMailId={}, newCorrespondenceLetterNo={}, originalCorrespondenceLetterNo={}",
				originalMail.getId(), newMail.getCorrespondenceLetterNo(), originalMail.getCorrespondenceLetterNo());
	}

	private boolean hasText(String value) {
		return value != null && !value.isBlank();
	}

	@Override
	@Transactional
	public MailActionResponse replyAll(Long mailId, MailActionRequest request, String loggedInUserId,
			List<MultipartFile> files) throws Exception {

		// 1. Validate session and request
		if (loggedInUserId == null || loggedInUserId.isBlank()) {
			throw new RuntimeException("User session expired");
		}

		if (mailId == null || request == null) {
			throw new RuntimeException("Mail ID and Reply All request are required");
		}

		// 2. Get selected mail
		Mail originalMail = mailRepository.findById(mailId)
				.orElseThrow(() -> new RuntimeException("Mail not found: " + mailId));

		// 3. Get root mail of conversation
		Mail rootMail = getThreadRoot(mailId);
		Long threadId = rootMail.getId();

		if (rootMail.getThreadId() == null) {
			rootMail.setThreadId(threadId);
			mailRepository.save(rootMail);
		}

		// 4. Prepare recipient user IDs
		List<String> toUserIds = cleanUserIds(request.getToUserIds());
		List<String> ccUserIds = cleanUserIds(request.getCcUserIds());
		List<String> bccUserIds = cleanUserIds(request.getBccUserIds());

		// 5. Add original sender if TO is empty
		if (toUserIds.isEmpty()) {
			String originalSenderId = originalMail.getSenderId();

			if (originalSenderId != null && !originalSenderId.isBlank() && !originalSenderId.equals(loggedInUserId)) {

				toUserIds.add(originalSenderId);
			}
		}

		// 6. Remove logged-in user from recipient lists
		toUserIds.removeIf(loggedInUserId::equals);
		ccUserIds.removeIf(loggedInUserId::equals);
		bccUserIds.removeIf(loggedInUserId::equals);

		// 7. Remove duplicate recipients across TO, CC and BCC
		Set<String> uniqueRecipients = new LinkedHashSet<>();

		toUserIds.removeIf(id -> !uniqueRecipients.add(id));
		ccUserIds.removeIf(id -> !uniqueRecipients.add(id));
		bccUserIds.removeIf(id -> !uniqueRecipients.add(id));

		if (toUserIds.isEmpty()) {
			throw new RuntimeException("At least one TO recipient is required for Reply All");
		}

		// 8. Validate recipient user IDs
		validateRecipientUserIds(toUserIds);
		validateRecipientUserIds(ccUserIds);
		validateRecipientUserIds(bccUserIds);

		// 9. Prepare subject
		String subject = request.getSubject();

		if (subject == null || subject.isBlank()) {
			subject = buildReplySubject(originalMail.getSubject());
		}

		// 10. Validate body
		String body = request.getBody();

		if (body == null || body.isBlank()) {
			throw new RuntimeException("Reply body is required");
		}

		// 11. Resolve contract ID
		String contractId = hasText(request.getContractId()) ? request.getContractId().trim()
				: originalMail.getContractId();

		// 12. Create new mail record
		Mail newMail = createNewMail(originalMail, loggedInUserId, subject, body, MailAction.REPLY_ALL, contractId,
				toUserIds);

		// 13. Copy project and contract information
		copyMailContext(originalMail, newMail, request);

		// 14. Set parent and root thread relationship
		newMail.setParentMailId(originalMail.getId());
		newMail.setThreadId(threadId);

		// 15. Save in mail table
		Mail savedMail = mailRepository.save(newMail);

		if (savedMail.getId() == null) {
			throw new RuntimeException("Reply All mail ID was not generated");
		}

		// 16. Save recipients in mail_recipient
		saveRecipients(savedMail.getId(), toUserIds, ccUserIds, bccUserIds);

		// 17. Save newly uploaded attachments
		if (files != null) {
			for (MultipartFile file : files) {
				if (file != null && !file.isEmpty()) {
					saveLocalAttachment(savedMail.getId(), file);
				}
			}
		}

		// 18. Update correspondence details on root mail
//	    updateCorrespondenceData(
//	            rootMail,
//	            request,
//	            threadId
//	    );

		// 19. Mark selected mail as replied
		markOriginalAsReplied(originalMail.getId(), loggedInUserId);

		// 20. Return response
		return buildResponse(savedMail, toUserIds, ccUserIds, bccUserIds, "Reply All sent successfully");
	}

	private boolean isEmail(String value) {

		if (value == null || value.trim().isEmpty()) {

			return false;
		}

		return value.trim().matches("^[A-Za-z0-9+_.-]+@[A-Za-z0-9.-]+$");
	}

	@Override
	@Transactional
	public MailActionResponse forward(Long mailId, MailActionRequest request, String loggedInUserId) throws Exception {

		// 1. Validate session and request
		if (loggedInUserId == null || loggedInUserId.isBlank()) {
			throw new RuntimeException("User session expired");
		}

		if (mailId == null || request == null) {
			throw new RuntimeException("Mail ID and Forward request are required");
		}

		// 2. Get original mail
		Mail originalMail = mailRepository.findById(mailId)
				.orElseThrow(() -> new RuntimeException("Mail not found: " + mailId));

		// 3. Get root mail of conversation
		Mail rootMail = getThreadRoot(mailId);
		Long threadId = rootMail.getId();

		if (rootMail.getThreadId() == null) {
			rootMail.setThreadId(threadId);
			mailRepository.save(rootMail);
		}

		// 4. Prepare recipients using user IDs
		List<String> toUserIds = cleanUserIds(request.getToUserIds());
		List<String> ccUserIds = cleanUserIds(request.getCcUserIds());
		List<String> bccUserIds = cleanUserIds(request.getBccUserIds());

		if (toUserIds.isEmpty()) {
			throw new RuntimeException("At least one TO recipient user ID is required for Forward");
		}

		// 5. Remove duplicates across recipient lists
		Set<String> uniqueRecipients = new LinkedHashSet<>();

		toUserIds.removeIf(id -> !uniqueRecipients.add(id));
		ccUserIds.removeIf(id -> !uniqueRecipients.add(id));
		bccUserIds.removeIf(id -> !uniqueRecipients.add(id));

		// 6. Validate recipient user IDs
		validateRecipientUserIds(toUserIds);
		validateRecipientUserIds(ccUserIds);
		validateRecipientUserIds(bccUserIds);

		// 7. Prepare subject
		String subject = request.getSubject();

		if (subject == null || subject.isBlank()) {
			subject = buildForwardSubject(originalMail.getSubject());
		}

		// 8. Prepare body
		String body = request.getBody();

		if (body == null || body.isBlank()) {
			body = originalMail.getBody();
		}

		if (body == null || body.isBlank()) {
			throw new RuntimeException("Forward body is required");
		}

		// 9. Resolve contract ID
		String contractId = hasText(request.getContractId()) ? request.getContractId().trim()
				: originalMail.getContractId();

		// 10. Create new forward mail
		Mail newMail = createNewMail(originalMail, loggedInUserId, subject, body, MailAction.FORWARD, contractId,
				toUserIds);

		// 11. Copy project and contract information
		copyMailContext(originalMail, newMail, request);

		// 12. Set parent and root thread relationship
		newMail.setParentMailId(originalMail.getId());
		newMail.setThreadId(threadId);

		// 13. Save forward mail in mail table
		Mail savedMail = mailRepository.save(newMail);

		if (savedMail.getId() == null) {
			throw new RuntimeException("Forward mail ID was not generated");
		}

		// 14. Save recipients in mail_recipient
		saveRecipients(savedMail.getId(), toUserIds, ccUserIds, bccUserIds);

		// 15. Copy original attachments to the new mail ID
		copyAttachments(originalMail.getId(), savedMail.getId());

		// 16. Return response
		return buildResponse(savedMail, toUserIds, ccUserIds, bccUserIds, "Mail forwarded successfully");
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

//	private Mail createNewMail(Mail originalMail, String loggedInUserId, String subject, String body, MailAction action,
//			String contractId, List<String> recipientUserIds) {
//
//		Mail mail = new Mail();
//
//		mail.setSenderId(loggedInUserId);
//
//		mail.setSubject(subject);
//
//		mail.setBody(body);
//
//		mail.setStatus(MailStatus.SENT);
//
//		mail.setDraft(false);
//
//		mail.setStarred(false);
//
//		mail.setArchived(false);
//
//		mail.setDeleted(false);
//
//		LocalDateTime now = LocalDateTime.now();
//		mail.setCreatedAt(now);
//		mail.setSentAt(now);
//
////		mail.setReferenceId(generateReferenceId(loggedInUserId, toEmails));
////		mail.setReferenceId(generateReferenceId());
//
//		if (contractId == null || contractId.isBlank()) {
//			throw new RuntimeException("Contract ID is required");
//		}
//
//		Contract contract = contractRepository.findContractById(contractId);
//
//		if (contract == null) {
//			throw new RuntimeException("Contract not found: " + contractId);
//		}
//
//		String contractShortName = contract.getContract_short_name();
//
//		if (contractShortName == null || contractShortName.isBlank()) {
//			throw new RuntimeException("Contract information is missing from the original mail");
//		}
//
//		String recipientUserId = recipientUserIds == null ? null
//				: recipientUserIds.stream().filter(id -> id != null && !id.isBlank()).findFirst().orElse(null);
//
//		if (recipientUserId == null) {
//			throw new RuntimeException("At least one recipient user ID is required to generate the reference ID");
//		}
//
//		String referenceId = generateReferenceId(contractShortName, contractId, loggedInUserId, recipientUserId);
//
//		mail.setReferenceId(referenceId);
//		mail.setContractShortName(contractShortName);
//
//		mail.setCategory(originalMail.getCategory());
//
//		mail.setRequiredResponse(false);
//
//		mail.setPriority(originalMail.getPriority());
//
//		mail.setMailAction(action);
//		return mail;
//	}

	private Mail createNewMail(Mail originalMail, String loggedInUserId, String subject, String body, MailAction action,
			String contractId, List<String> recipientUserIds) {

		if (originalMail == null) {
			throw new IllegalArgumentException("Original mail not found.");
		}

		if (loggedInUserId == null || loggedInUserId.isBlank()) {
			throw new IllegalArgumentException("Logged-in user ID is required.");
		}

		if (recipientUserIds == null || recipientUserIds.isEmpty()) {
			throw new IllegalArgumentException("At least one TO recipient is required.");
		}

		// Validate logged-in user
		User loggedInUser = loginRepository.findById(loggedInUserId.trim())
				.orElseThrow(() -> new RuntimeException("Logged-in user not found: " + loggedInUserId));

		// Resolve contract ID from request or original mail
		String resolvedContractId = contractId != null && !contractId.isBlank() ? contractId.trim()
				: originalMail.getContractId();

		if (resolvedContractId == null || resolvedContractId.isBlank()) {
			throw new IllegalArgumentException("Contract ID is required to generate the mail reference ID.");
		}

		// Validate contract
		Contract contract = contractRepository.findByContractId(resolvedContractId)
				.orElseThrow(() -> new RuntimeException("Contract not found: " + resolvedContractId));

		// First get the short name from the original mail
		String contractShortName = originalMail.getContractShortName();

		// If not available, get it from the contract table
		if (contractShortName == null || contractShortName.isBlank()) {
			contractShortName = contract.getContract_short_name();
		}

		// Final validation
		if (contractShortName == null || contractShortName.isBlank()) {
			throw new RuntimeException(
					"Contract short name is missing in both original mail and contract: " + resolvedContractId);
		}

		// Get first valid TO recipient user ID
		String recipientUserId = recipientUserIds.stream().filter(id -> id != null && !id.isBlank()).map(String::trim)
				.findFirst().orElseThrow(() -> new RuntimeException(
						"At least one recipient user ID is required to generate the reference ID."));

		// Validate recipient
		loginRepository.findById(recipientUserId)
				.orElseThrow(() -> new RuntimeException("Recipient user not found: " + recipientUserId));

		// Generate reference ID
		String referenceId = generateReferenceId(contractShortName, resolvedContractId, loggedInUserId.trim(),
				recipientUserId);

		// Create new mail record
		Mail newMail = new Mail();

		newMail.setSenderId(loggedInUser.getUserId());
		newMail.setSubject(subject);
		newMail.setBody(body);

		newMail.setStatus(MailStatus.SENT);
		newMail.setDraft(false);
		newMail.setDeleted(false);
		newMail.setArchived(false);
		newMail.setStarred(false);

		newMail.setCreatedAt(LocalDateTime.now());
		newMail.setSentAt(LocalDateTime.now());

		// Thread relationship
		newMail.setParentMailId(originalMail.getId());

		// Copy original mail context
		newMail.setProjectId(originalMail.getProjectId());
		newMail.setContractId(resolvedContractId);
		newMail.setContractShortName(contractShortName);
		newMail.setCorrespondenceLetterNo(originalMail.getCorrespondenceLetterNo());

		// Reference and mail properties
		newMail.setReferenceId(referenceId);
		newMail.setCategory(originalMail.getCategory());
		newMail.setPriority(originalMail.getPriority());

		newMail.setRequiredResponse(false);
		newMail.setTargetResponseDate(null);

		// Action type
		newMail.setMailAction(action);

		return newMail;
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

	// ============================================================
// INTERNAL RECIPIENTS - USER ID BASED
// ============================================================

	private void saveInternalRecipients(Long mailId, List<String> toUserIds, List<String> ccUserIds,
			List<String> bccUserIds) {

		saveInternalRecipientType(mailId, toUserIds, RecipientType.TO);
		saveInternalRecipientType(mailId, ccUserIds, RecipientType.CC);
		saveInternalRecipientType(mailId, bccUserIds, RecipientType.BCC);
	}

	private void saveInternalRecipientType(Long mailId, List<String> userIds, RecipientType type) {

		if (userIds == null || userIds.isEmpty()) {
			return;
		}

		Set<String> processedUserIds = new HashSet<>();

		for (String value : userIds) {
			if (value == null || value.isBlank()) {
				continue;
			}

			String userId = value.trim();

			// Validate the exact user ID.
			User user = loginRepository.findByUserId(userId)
					.orElseThrow(() -> new RuntimeException("Recipient not found for user ID: " + userId));

			String actualUserId = user.getUserId();

			if (actualUserId == null || actualUserId.isBlank()) {
				throw new RuntimeException("Recipient user ID is missing: " + userId);
			}

			// Prevent duplicate recipients within the same type.
			if (!processedUserIds.add(actualUserId)) {
				continue;
			}

			MailRecipient recipient = new MailRecipient();
			recipient.setMailId(mailId);
			recipient.setUserId(actualUserId);
			recipient.setEmailId(user.getEmailId());
			recipient.setRecipientType(type);
			recipient.setDelivered(true);
			recipient.setRead(false);
			recipient.setAcknowledged(false);
			recipient.setReplied(false);

			mailRecipientRepository.save(recipient);
		}
	}

	// ============================================================
	// RESOLVE USER IDS TO EMAILS FOR NOTIFICATIONS ONLY
	// ============================================================

	private List<String> resolveEmailsFromUserIds(List<String> userIds) {

		if (userIds == null || userIds.isEmpty()) {
			return new ArrayList<>();
		}

		List<String> emails = new ArrayList<>();
		Set<String> processedUserIds = new HashSet<>();

		for (String value : userIds) {
			if (value == null || value.isBlank()) {
				continue;
			}

			String userId = value.trim();

			if (!processedUserIds.add(userId)) {
				continue;
			}

			User user = loginRepository.findByUserId(userId)
					.orElseThrow(() -> new RuntimeException("Recipient not found for user ID: " + userId));

			String email = user.getEmailId();

			if (email == null || email.isBlank()) {
				throw new RuntimeException("Email address not found for user ID: " + userId);
			}

			emails.add(email.trim());
		}

		return emails;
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

		Set<Long> threadIds = new HashSet<>();

		// 1. Find starred received mails
		List<MailRecipient> recipientStars = mailRecipientRepository.findStarredRecipients(userId);

		for (MailRecipient recipient : recipientStars) {

			if (recipient == null || recipient.getMailId() == null) {
				continue;
			}

			Mail mail = mailRepository.findById(recipient.getMailId()).orElse(null);

			if (mail == null) {
				continue;
			}

			Long threadId = mail.getThreadId() != null ? mail.getThreadId() : mail.getId();

			threadIds.add(threadId);
		}

		// 2. Find starred sent mails
		List<Mail> sentStars = mailRepository.findStarredSentMails(userId);

		for (Mail mail : sentStars) {

			if (mail == null || mail.getId() == null) {
				continue;
			}

			Long threadId = mail.getThreadId() != null ? mail.getThreadId() : mail.getId();

			threadIds.add(threadId);
		}

		if (threadIds.isEmpty()) {
			return new ArrayList<>();
		}

		// 3. Load all messages in those threads
		List<Mail> threadMails = mailRepository.findAllMessagesByThreadIds(threadIds);

		// 4. Build DTOs
		List<StarredMailDTO> result = new ArrayList<>();

		for (Mail mail : threadMails) {

			if (mail == null || mail.getId() == null) {
				continue;
			}

			boolean starredByUser = false;

			if (userId.equals(mail.getSenderId())) {

				// Sent mail: starred status belongs to the mail
				starredByUser = Boolean.TRUE.equals(mail.getStarred());

			} else {

				// Received mail: starred status belongs to this recipient
				Optional<MailRecipient> recipientOptional = mailRecipientRepository.findByMailIdAndUserId(mail.getId(),
						userId);

				if (recipientOptional.isPresent()) {
					starredByUser = Boolean.TRUE.equals(recipientOptional.get().getStarred());
				}
			}

			StarredMailDTO dto = buildStarredMailDTO(mail, userId, starredByUser);

			result.add(dto);
		}

		// 5. Sort newest first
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

			return b.getSentAt().compareTo(a.getSentAt());
		});

		return result;
	}

	private StarredMailDTO buildStarredMailDTO(Mail mail, String userId, boolean recipientStarred) {

		StarredMailDTO dto = new StarredMailDTO();

		// =========================================
		// BASIC MAIL DETAILS
		// =========================================

		dto.setId(mail.getId());
		dto.setSubject(mail.getSubject());
		dto.setBody(mail.getBody());

		dto.setSenderId(mail.getSenderId());
		dto.setSenderName(getUserNameById(mail.getSenderId()));

		dto.setReferenceId(mail.getReferenceId());
		dto.setCategory(mail.getCategory());

		dto.setRequiredResponse(Boolean.TRUE.equals(mail.getRequiredResponse()));

		dto.setResponseDate(mail.getTargetResponseDate());
		dto.setPriority(mail.getPriority());
		dto.setCorrespondenceLetterNo(mail.getCorrespondenceLetterNo());
		dto.setCreatedAt(mail.getCreatedAt());
		dto.setSentAt(mail.getSentAt());
		dto.setParentMailId(mail.getParentMailId());
		dto.setThreadId(mail.getThreadId());
		dto.setMailAction(mail.getMailAction());

		// =========================================
		// STARRED STATUS
		// =========================================

		dto.setStarred(recipientStarred);

		// =========================================
		// RECIPIENTS: USER IDs AND USERNAMES ONLY
		// =========================================

		List<MailRecipient> recipients = mailRecipientRepository.findAllByMailId(mail.getId());

		List<String> toUserIds = new ArrayList<>();
		List<String> ccUserIds = new ArrayList<>();
		List<String> bccUserIds = new ArrayList<>();

		List<String> toUserNames = new ArrayList<>();
		List<String> ccUserNames = new ArrayList<>();
		List<String> bccUserNames = new ArrayList<>();

		for (MailRecipient recipient : recipients) {

			if (recipient == null || recipient.getUserId() == null || recipient.getUserId().isBlank()) {
				continue;
			}

			String emailId = recipient.getEmailId();

			if (emailId == null || emailId.trim().isEmpty()) {
				continue;
			}

			String recipientUserId = recipient.getUserId();
			String recipientUserName = getUserNameById(recipientUserId);

			if (recipient.getRecipientType() == RecipientType.TO) {

				toUserIds.add(recipientUserId);
				toUserNames.add(recipientUserName);

			} else if (recipient.getRecipientType() == RecipientType.CC) {

				ccUserIds.add(recipientUserId);
				ccUserNames.add(recipientUserName);

			} else if (recipient.getRecipientType() == RecipientType.BCC) {

				bccUserIds.add(recipientUserId);
				bccUserNames.add(recipientUserName);
			}
		}

		dto.setToUserIds(toUserIds);
		dto.setCcUserIds(ccUserIds);
		dto.setBccUserIds(bccUserIds);

		dto.setToUserNames(toUserNames);
		dto.setCcUserNames(ccUserNames);
		dto.setBccUserNames(bccUserNames);

		// =========================================
		// TAGS
		// =========================================

		dto.setTags(new ArrayList<>());

		// =========================================
		// ATTACHMENTS
		// =========================================

		dto.setAttachments(new ArrayList<>());

		// =========================================
		// REPOSITORY DOCUMENT IDS
		// =========================================

		List<Long> repositoryDocumentIds = new ArrayList<>();

		if (mail.getRepositoryDocuments() != null) {
			repositoryDocumentIds = mail.getRepositoryDocuments().stream()
					.filter(document -> document != null && document.getId() != null).map(document -> document.getId())
					.collect(Collectors.toList());
		}

		dto.setRepositoryDocumentIds(repositoryDocumentIds);

		// =========================================
		// LINKED DOCUMENT IDS
		// =========================================

		List<Long> linkedDocumentIds = new ArrayList<>();

		if (mail.getLinkedDocuments() != null) {
			linkedDocumentIds = mail.getLinkedDocuments().stream()
					.filter(document -> document != null && document.getId() != null).map(document -> document.getId())
					.collect(Collectors.toList());
		}

		dto.setLinkedDocumentIds(linkedDocumentIds);

		return dto;
	}

	private String getUserNameById(String userId) {

		if (userId == null || userId.isBlank()) {
			return "Unknown User";
		}

		return loginRepository.findByUserId(userId).map(User::getUserName)
				.filter(name -> name != null && !name.isBlank()).orElse(userId);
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

	}

	@Override
	public List<InboxMailDTO> getMailsByLabel(String labelName, String userId) {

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

				System.out.println("LABEL CHECK -> requested = [" + requestedLabel + "] , mailTag = [" + dbTag + "]");

				if (dbTag.equalsIgnoreCase(requestedLabel)) {

					result.add(mail);

					break;
				}
			}
		}

		System.out.println("LABEL = " + labelName + " | MATCHED MAILS = " + result.size());

		return result;
	}

	private void verifyAttachmentAccess(MailAttachment attachment, String userId) {

		if (userId == null || userId.isBlank()) {
			throw new SecurityException("User session expired");
		}

		if (attachment == null || attachment.getMailId() == null) {
			throw new IllegalArgumentException("Invalid attachment");
		}

		Mail mail = mailRepository.findById(attachment.getMailId())
				.orElseThrow(() -> new IllegalArgumentException("Mail not found"));

		boolean isSender = userId.equals(mail.getSenderId());

		boolean isRecipient = mailRecipientRepository.findByMailId(mail.getId()).stream()
				.anyMatch(recipient -> userId.equals(recipient.getUserId()));

		if (!isSender && !isRecipient) {
			throw new SecurityException("You are not authorized to access this attachment");
		}
	}

	@Override
	public Resource getAttachment(Long attachmentId, String userId) {

		MailAttachment attachment = mailAttachmentRepository.findById(attachmentId)
				.orElseThrow(() -> new RuntimeException("Attachment not found: " + attachmentId));

		verifyAttachmentAccess(attachment, userId);

		Path filePath;

		// =====================================================
		// LOCAL ATTACHMENT
		// =====================================================

		if ("LOCAL".equalsIgnoreCase(attachment.getAttachmentType())) {

			String path = attachment.getFilePath();
		    File file = new File(path);


			if (path == null || path.trim().isEmpty()) {
				throw new RuntimeException("File path not found for attachment: " + attachmentId);
			}

			filePath = Paths.get(path);
			
			  System.out.println("========== ATTACHMENT DEBUG ==========");
			    System.out.println("Attachment ID: " + attachment.getId());
			    System.out.println("File path: " + path);
			    System.out.println("File exists: " + file.exists());
			    System.out.println("Is file: " + file.isFile());
			    System.out.println("Can read: " + file.canRead());
			    System.out.println("======================================");

			// If filePath points to directory and storage_file_name
			// contains actual generated filename
			if (Files.isDirectory(filePath) && attachment.getStorageFileName() != null
					&& !attachment.getStorageFileName().trim().isEmpty()) {

				filePath = filePath.resolve(attachment.getStorageFileName());
			}

		}

		// =====================================================
		// REPOSITORY ATTACHMENT
		// =====================================================

		else if ("REPOSITORY".equalsIgnoreCase(attachment.getAttachmentType())) {

			Long repositoryDocumentId = attachment.getRepositoryDocumentId();

			if (repositoryDocumentId == null) {
				throw new RuntimeException("Repository document ID not found for attachment: " + attachmentId);
			}

			DocumentRepository document = documentRepository.findById(repositoryDocumentId)
					.orElseThrow(() -> new RuntimeException("Repository document not found: " + repositoryDocumentId));

			if (document.getFilePath() == null || document.getFilePath().trim().isEmpty()) {

				throw new RuntimeException("Repository file path not found: " + repositoryDocumentId);
			}

			filePath = Paths.get(document.getFilePath());
		}

		else {

			throw new RuntimeException("Unsupported attachment type: " + attachment.getAttachmentType());
		}

		// =====================================================
		// CHECK FILE
		// =====================================================

		try {

			if (!Files.exists(filePath)) {

				throw new RuntimeException("Attachment file does not exist: " + filePath);
			}

			if (!Files.isRegularFile(filePath)) {

				throw new RuntimeException("Attachment path is not a file: " + filePath);
			}

			Resource resource = new UrlResource(filePath.toUri());

			if (!resource.exists() || !resource.isReadable()) {

				throw new RuntimeException("Attachment file is not readable: " + filePath);
			}

			return resource;

		} catch (IOException e) {

			throw new RuntimeException("Failed to read attachment: " + e.getMessage(), e);
		}
	}

	@Override
	public String getUserAndOrganizationDisplayName(String userId) {

		if (userId == null || userId.isBlank()) {
			return "Unknown User";
		}

		User user = loginRepository.findById(userId.trim()).orElse(null);

		if (user == null) {
			return "Unknown User";
		}

		String userName = user.getUserName() != null ? user.getUserName() : "Unknown User";

		String organizationName = "Unknown Organisation";

		// Get contractor ID from user's organization column
		String organizationId = user.getOrganization();

		if (organizationId != null && !organizationId.isBlank()) {

			Contractor contractor = contractorRepository.findByContractorId(organizationId.trim()).orElse(null);

			if (contractor != null) {
				organizationName = contractor.getContractorName();
			}
		}

		return userName + " (" + organizationName + ")";
	}

	private Long saveThreadMessage(Mail mail, String senderId, String subject, String body, MailAction action,
			List<String> toUserIds, List<String> ccUserIds, List<String> bccUserIds) {

		// Initialize the thread ID once.
		if (mail.getThreadId() == null) {
			mail.setThreadId(mail.getId());
		}

		Long threadId = mail.getThreadId();

		List<MailThreadMessage> existingMessages = mailThreadMessageRepository
				.findByMailIdOrderBySentAtAsc(mail.getId());

		// Preserve the original message before updating the main Mail.
		if (existingMessages.isEmpty()) {

			MailThreadMessage original = new MailThreadMessage();

			original.setMailId(mail.getId());
			original.setThreadId(threadId);
			original.setParentMessageId(null);
			original.setSenderId(mail.getSenderId());
			original.setSubject(mail.getSubject());
			original.setBody(mail.getBody());
			original.setAction(null);

			MailThreadMessage savedOriginal = mailThreadMessageRepository.save(original);

			// Save original recipient snapshot.
			List<MailRecipient> originalRecipients = mailRecipientRepository.findByMailId(mail.getId());

			for (MailRecipient recipient : originalRecipients) {
				MailThreadRecipient threadRecipient = new MailThreadRecipient();

				threadRecipient.setThreadMessageId(savedOriginal.getId());
				threadRecipient.setUserId(recipient.getUserId());
				threadRecipient.setRecipientType(recipient.getRecipientType());

				mailThreadRecipientRepository.save(threadRecipient);
			}
		}

		// Determine the previous message in this thread.
		List<MailThreadMessage> messages = mailThreadMessageRepository.findByMailIdOrderBySentAtAsc(mail.getId());

		Long parentMessageId = messages.isEmpty() ? null : messages.get(messages.size() - 1).getId();

		// Save the new reply.
		MailThreadMessage reply = new MailThreadMessage();

		reply.setMailId(mail.getId());
		reply.setThreadId(threadId);
		reply.setParentMessageId(parentMessageId);
		reply.setSenderId(senderId);
		reply.setSubject(subject);
		reply.setBody(body);
		reply.setAction(action);

		MailThreadMessage savedReply = mailThreadMessageRepository.save(reply);

		// Save this reply's recipient snapshot.
		saveThreadRecipients(savedReply.getId(), toUserIds, ccUserIds, bccUserIds);

		return savedReply.getId();
	}

	private void saveThreadRecipients(Long threadMessageId, List<String> toUserIds, List<String> ccUserIds,
			List<String> bccUserIds) {

		saveThreadRecipientType(threadMessageId, toUserIds, RecipientType.TO);

		saveThreadRecipientType(threadMessageId, ccUserIds, RecipientType.CC);

		saveThreadRecipientType(threadMessageId, bccUserIds, RecipientType.BCC);
	}

	private void saveThreadRecipientType(Long threadMessageId, List<String> userIds, RecipientType type) {

		if (userIds == null) {
			return;
		}

		for (String userId : userIds) {

			if (userId == null || userId.isBlank()) {
				continue;
			}

			MailThreadRecipient recipient = new MailThreadRecipient();

			recipient.setThreadMessageId(threadMessageId);
			recipient.setUserId(userId.trim());
			recipient.setRecipientType(type);

			mailThreadRecipientRepository.save(recipient);
		}
	}

	@Transactional
	public List<MailThreadMessageDTO> getMailThread(Long mailId) {

		Mail mail = mailRepository.findById(mailId).orElseThrow(() -> new RuntimeException("Mail not found"));

		Long threadId = mail.getThreadId() != null ? mail.getThreadId() : mail.getId();

		List<MailThreadMessage> messages = mailThreadMessageRepository.findByThreadIdOrderBySentAtAsc(threadId);

		List<MailThreadMessageDTO> result = new ArrayList<>();

		for (MailThreadMessage message : messages) {

			MailThreadMessageDTO dto = new MailThreadMessageDTO();

			dto.setId(message.getId());
			dto.setMailId(message.getMailId());
			dto.setThreadId(message.getThreadId());
			dto.setParentMessageId(message.getParentMessageId());
			dto.setSenderId(message.getSenderId());
			dto.setSubject(message.getSubject());
			dto.setBody(message.getBody());
			dto.setAction(message.getAction() == null ? "ORIGINAL" : message.getAction().name());
			dto.setSentAt(message.getSentAt());

			List<MailThreadRecipient> recipients = mailThreadRecipientRepository.findByThreadMessageId(message.getId());

			dto.setToUserIds(recipients.stream().filter(r -> r.getRecipientType() == RecipientType.TO)
					.map(MailThreadRecipient::getUserId).toList());

			dto.setCcUserIds(recipients.stream().filter(r -> r.getRecipientType() == RecipientType.CC)
					.map(MailThreadRecipient::getUserId).toList());

			dto.setBccUserIds(recipients.stream().filter(r -> r.getRecipientType() == RecipientType.BCC)
					.map(MailThreadRecipient::getUserId).toList());

			result.add(dto);
		}

		return result;
	}
}