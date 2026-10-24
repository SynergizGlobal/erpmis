package com.swr.swrbackend.controller;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import com.swr.swrbackend.DTO.Contract;
import com.swr.swrbackend.DTO.CreateMailRequest;
import com.swr.swrbackend.DTO.DirectSendMailRequest;
import com.swr.swrbackend.DTO.InboxMailDTO;
import com.swr.swrbackend.DTO.MailActionRequest;
import com.swr.swrbackend.DTO.MailActionResponse;
import com.swr.swrbackend.DTO.MailDetailsDTO;
import com.swr.swrbackend.DTO.SendMailRequest;
import com.swr.swrbackend.entity.Mail;
import com.swr.swrbackend.entity.MailAttachment;
import com.swr.swrbackend.entity.MailRecipient;
import com.swr.swrbackend.entity.User;
import com.swr.swrbackend.repo.ContractRepository;
import com.swr.swrbackend.repo.IContractRepo;
import com.swr.swrbackend.repo.LoginRepository;
import com.swr.swrbackend.repo.MailAttachmentRepository;
import com.swr.swrbackend.repo.MailRecipientRepository;
import com.swr.swrbackend.service.MailService;
import com.swr.swrbackend.DTO.SentMailDTO;
import com.swr.swrbackend.DTO.StarredMailDTO;
import com.swr.swrbackend.DTO.TrashMailDTO;

import jakarta.servlet.http.HttpSession;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;

import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;

@RestController
@RequestMapping("/api/mail")
public class MailController {

	@Autowired
	private MailService mailService;

	@Autowired
	private MailAttachmentRepository mailAttachmentRepository;
	
	@Autowired
	private LoginRepository loginRepository;

	@Autowired
	private ContractRepository contractRepository;
	
	@Autowired
	private IContractRepo contractRepo;

	@Autowired
	private MailRecipientRepository mailRecipientRepository;

	// Save Draft
	@PostMapping(value = "/draft", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
	public ResponseEntity<?> saveDraft(@RequestPart("mailData") String mailDataJson,
			@RequestPart(value = "files", required = false) List<MultipartFile> files, HttpSession session) {

		try {

			String userId = (String) session.getAttribute("userId");

		
			if (userId == null || userId.trim().isEmpty()) {

				return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("User session expired. Please login again.");
			}

			ObjectMapper objectMapper = new ObjectMapper();

			objectMapper.registerModule(new JavaTimeModule());

			CreateMailRequest request = objectMapper.readValue(mailDataJson, CreateMailRequest.class);

			Mail mail = mailService.saveDraft(request, files, userId);

			return ResponseEntity.ok(mail);

		} catch (Exception e) {

			e.printStackTrace();

			return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
					.body("Failed to save draft: " + e.getMessage());
		}
	}

	@PutMapping(value = "/draft/{mailId}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
	public ResponseEntity<?> updateDraft(@PathVariable Long mailId, @RequestPart("mailData") String mailDataJson,
			@RequestPart(value = "files", required = false) List<MultipartFile> files, HttpSession session) {
		try {
			String userId = (String) session.getAttribute("userId");
			if (userId == null || userId.trim().isEmpty()) {
				return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("User session expired. Please login again.");
			}
			ObjectMapper objectMapper = new ObjectMapper();
			objectMapper.registerModule(new JavaTimeModule());
			CreateMailRequest request = objectMapper.readValue(mailDataJson, CreateMailRequest.class);
			Mail mail = mailService.updateDraft(mailId, request, files, userId);
			return ResponseEntity.ok(mail);
		} catch (Exception e) {
			e.printStackTrace();
			return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
					.body("Failed to update draft: " + e.getMessage());
		}
	}

	@PostMapping(value = "/draft/{mailId}/send", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
	public ResponseEntity<?> sendDraft(@PathVariable Long mailId, @RequestPart("mailData") String mailDataJson,
			@RequestPart(value = "files", required = false) List<MultipartFile> files, HttpSession session) {

		try {
			String userId = (String) session.getAttribute("userId");

			if (userId == null || userId.trim().isEmpty()) {
				return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("User session expired. Please login again.");
			}

			ObjectMapper objectMapper = new ObjectMapper();
			objectMapper.registerModule(new JavaTimeModule());

			CreateMailRequest request = objectMapper.readValue(mailDataJson, CreateMailRequest.class);

			Mail sentMail = mailService.sendDraft(mailId, request, files, userId);

			return ResponseEntity.ok(sentMail);

		} catch (Exception e) {
			e.printStackTrace();

			return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
					.body("Failed to send draft: " + e.getMessage());
		}
	}

	// Get Drafts
	@GetMapping("/drafts")
	public ResponseEntity<?> getDrafts(HttpSession session) {

		try {

			String userId = (String) session.getAttribute("userId");

			System.out.println("GET DRAFT USER ID: " + userId);

			if (userId == null || userId.trim().isEmpty()) {

				return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("User session expired. Please login again.");
			}

			List<Mail> drafts = mailService.getDrafts(userId);

			return ResponseEntity.ok(drafts);

		} catch (Exception e) {

			e.printStackTrace();

			return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
					.body("Failed to get drafts: " + e.getMessage());
		}
	}

	@PostMapping(value = "/send", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
	public ResponseEntity<?> sendDirectMail(@RequestPart("mailData") String mailDataJson,
			@RequestPart(value = "files", required = false) List<MultipartFile> files, HttpSession session) {

		try {

			String loggedInUserId = (String) session.getAttribute("userId");

			if (loggedInUserId == null || loggedInUserId.trim().isEmpty()) {

				return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("User session expired. Please login again.");
			}

			ObjectMapper objectMapper = new ObjectMapper();
			objectMapper.registerModule(new JavaTimeModule());

			DirectSendMailRequest request = objectMapper.readValue(mailDataJson, DirectSendMailRequest.class);

			mailService.sendDirectMail(request, files, loggedInUserId);

			return ResponseEntity.ok("Mail sent successfully");

		} catch (Exception e) {

			e.printStackTrace();

			return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
					.body("Failed to send mail: " + e.getMessage());
		}
	}


@GetMapping("/generate-reference")
public ResponseEntity<String> generateReference(HttpSession session,
        @RequestParam String contractShortName) {

    Object userIdObject = session.getAttribute("userId");

    if (userIdObject == null) {
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                .body("User session has expired. Please log in again.");
    }

    String senderUserId = userIdObject.toString();

    String reference = mailService.generateReferenceId(
            contractShortName,
            senderUserId
    );

    return ResponseEntity.ok(reference);
}

	
	
//	@GetMapping("/generate-reference")
//	public ResponseEntity<String> generateReference(
//	        @RequestParam List<String> toEmails,
//	        Principal principal) {
//
//	    if (principal == null) {
//	        return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
//	                .body("User is not authenticated.");
//	    }
//
//	    String loggedInUserId = getLoggedInUserId(principal);
//
//	    try {
//	        String referenceId =
//	                mailService.generateReferenceId(loggedInUserId, toEmails);
//
//	        return ResponseEntity.ok(referenceId);
//
//	    } catch (IllegalArgumentException e) {
//	        return ResponseEntity.badRequest().body(e.getMessage());
//	    }
//	}

	// =========================================================
	// SEND MAIL
	// =========================================================

	@PostMapping(value = "/{mailId}/send", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
	public ResponseEntity<?> sendMail(@PathVariable Long mailId,

			@RequestPart("mail") SendMailRequest request,

			@RequestPart(value = "files", required = false) List<MultipartFile> files,

			HttpSession session) {

		try {

			String loggedInUserId = (String) session.getAttribute("userId");

			System.out.println("SEND MAIL USER ID: " + loggedInUserId);

			if (loggedInUserId == null || loggedInUserId.trim().isEmpty()) {

				return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("User session expired. Please login again.");
			}

			mailService.sendMail(mailId, request, files, loggedInUserId);

			return ResponseEntity.ok("Mail sent successfully");

		} catch (Exception e) {

			e.printStackTrace();

			return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
					.body("Failed to send mail: " + e.getMessage());
		}
	}

	// Sent Mail
//	@GetMapping("/sent/{userId}")
//	public ResponseEntity<List<Mail>> getSentMails(@PathVariable String userId) {
//
//		return ResponseEntity.ok(mailService.getSentMails(userId));
//	}

	// Inbox
	// =========================================================
	// INBOX - CURRENT LOGGED-IN USER
	// =========================================================

	@GetMapping("/inbox")
	public ResponseEntity<?> getInbox(HttpSession session) {

		try {

			String userId = (String) session.getAttribute("userId");

			System.out.println("INBOX USER ID: " + userId);

			if (userId == null || userId.trim().isEmpty()) {

				return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("User session expired. Please login again.");
			}

			List<InboxMailDTO> inbox = mailService.getInbox(userId);

			return ResponseEntity.ok(inbox);

		} catch (Exception e) {

			e.printStackTrace();

			return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
					.body("Failed to get inbox: " + e.getMessage());
		}
	}

	
	@GetMapping("/dashboard")
	public ResponseEntity<?> getMailDashboard(HttpSession session) {
		try {
			String userId = (String) session.getAttribute("userId");

			if (userId == null || userId.trim().isEmpty()) {
				return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
						.body("Session expired. Please log in again.");
			}

			List<InboxMailDTO> inbox = mailService.getInbox(userId);
			List<SentMailDTO> sent = mailService.getSentMails(userId);

			List<Map<String, Object>> rows = new ArrayList<>();
			LocalDate today = LocalDate.now();

			// SENT MAILS
			for (SentMailDTO mail : sent) {
				List<MailRecipient> recipients =
						mailRecipientRepository.findByMailId(mail.getId());

				boolean replied = recipients.stream()
						.anyMatch(r -> Boolean.TRUE.equals(r.getReplied()));

				LocalDateTime replyTime = recipients.stream()
						.map(MailRecipient::getRepliedAt)
						.filter(value -> value != null)
						.max(LocalDateTime::compareTo)
						.orElse(null);

				String dueDate = dashboardDate(mail.getTargetResponseDate());
				String status = dashboardStatus(
						mail.getRequiredResponse(), replied, dueDate, today);

				List<String> to = mail.getTo() != null
						? mail.getTo()
						: new ArrayList<>();

				String recipientNames = to.isEmpty()
						? "—"
						: String.join(", ", to);

				Map<String, Object> row = new HashMap<>();
				row.put("id", mail.getId());
				row.put("mailId", mail.getId());
				row.put("mailType", "SENT");
				row.put("contract", dashboardText(mail.getCategory()));
				row.put("contractor", recipientNames);
				row.put("mailNo", dashboardText(mail.getReferenceId(),
						"#MAIL-" + mail.getId()));
				row.put("reference", dashboardText(mail.getReferenceId()));
				row.put("subject", dashboardText(mail.getSubject()));
				row.put("date", dashboardDate(
						mail.getSentAt() != null
								? mail.getSentAt()
								: mail.getCreatedAt()));
				row.put("replyRequired",
						Boolean.TRUE.equals(mail.getRequiredResponse()) ? "Yes" : "No");
				row.put("dueDate", dueDate);
				row.put("person", recipientNames);
				row.put("designation", "");
				row.put("replied", replied ? "Yes"
						: Boolean.TRUE.equals(mail.getRequiredResponse()) ? "No" : "—");
				row.put("replyMailNo", "—");
				row.put("replyReference", "");
				row.put("replyDate", replyTime != null
						? replyTime.toLocalDate().toString() : "");
				row.put("status", status);

				rows.add(row);
			}

			// INBOX MAILS
			for (InboxMailDTO mail : inbox) {
				boolean replied = mail.isReplied();
				String dueDate = dashboardDate(mail.getTargetResponseDate());

				String status = dashboardStatus(
						mail.getRequiredResponse(), replied, dueDate, today);

				Long mailId = mail.getMailId() != null
						? mail.getMailId()
						: mail.getId();

				Map<String, Object> row = new HashMap<>();
				row.put("id", mailId);
				row.put("mailId", mailId);
				row.put("mailType", "INBOX");
				row.put("contract", dashboardText(mail.getCategory()));
				row.put("contractor", dashboardText(mail.getSenderEmail(),
						mail.getSenderId()));
				row.put("mailNo", dashboardText(mail.getReferenceId(),
						"#MAIL-" + mailId));
				row.put("reference", dashboardText(mail.getReferenceId()));
				row.put("subject", dashboardText(mail.getSubject()));
				row.put("date", dashboardDate(
						mail.getSentAt() != null
								? mail.getSentAt()
								: mail.getCreatedAt()));
				row.put("replyRequired",
						Boolean.TRUE.equals(mail.getRequiredResponse()) ? "Yes" : "No");
				row.put("dueDate", dueDate);
				row.put("person", "Current user");
				row.put("designation", "");
				row.put("replied", replied ? "Yes"
						: Boolean.TRUE.equals(mail.getRequiredResponse()) ? "No" : "—");
				row.put("replyMailNo", "—");
				row.put("replyReference", "");
				row.put("replyDate", mail.getRepliedAt() != null
						? mail.getRepliedAt().toLocalDate().toString() : "");
				row.put("status", status);

				rows.add(row);
			}

			rows.sort((a, b) -> String.valueOf(b.get("date"))
					.compareTo(String.valueOf(a.get("date"))));

			long required = rows.stream()
					.filter(r -> "Yes".equals(r.get("replyRequired")))
					.count();

			long repliedCount = rows.stream()
					.filter(r -> "Replied".equals(r.get("status")))
					.count();

			long pendingToReply = rows.stream()
					.filter(r -> "INBOX".equals(r.get("mailType")))
					.filter(r -> "Pending".equals(r.get("status"))
							|| "Overdue".equals(r.get("status")))
					.count();

			long pendingWithOthers = rows.stream()
					.filter(r -> "SENT".equals(r.get("mailType")))
					.filter(r -> "Pending".equals(r.get("status"))
							|| "Overdue".equals(r.get("status")))
					.count();

			long overdue = rows.stream()
					.filter(r -> "Overdue".equals(r.get("status")))
					.count();

			Map<String, Object> summary = new HashMap<>();
			summary.put("totalMail", rows.size());
			summary.put("replyRequired", required);
			summary.put("replied", repliedCount);
			summary.put("pendingToReply", pendingToReply);
			summary.put("pendingWithOthers", pendingWithOthers);
			summary.put("overdueMails", overdue);

			Map<String, Object> response = new HashMap<>();
			response.put("summary", summary);
			response.put("rows", rows);

			return ResponseEntity.ok(response);

		} catch (Exception e) {
			e.printStackTrace();
			return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
					.body("Failed to load mail dashboard: " + e.getMessage());
		}
	}

	private String dashboardDate(Object value) {
		if (value == null) {
			return "";
		}

		String text = value.toString();
		return text.length() >= 10 ? text.substring(0, 10) : text;
	}

	private String dashboardText(String value) {
		return dashboardText(value, "—");
	}

	private String dashboardText(String value, String fallback) {
		return value == null || value.trim().isEmpty() ? fallback : value;
	}

	private String dashboardStatus(
			Boolean requiredResponse,
			boolean replied,
			String dueDate,
			LocalDate today) {

		if (!Boolean.TRUE.equals(requiredResponse)) {
			return "No Reply Required";
		}

		if (replied) {
			return "Replied";
		}

		if (!dueDate.isEmpty()) {
			try {
				if (LocalDate.parse(dueDate).isBefore(today)) {
					return "Overdue";
				}
			} catch (Exception ignored) {
				// Ignore malformed dates; treat them as pending.
			}
		}

		return "Pending";
	}


	@GetMapping("/{mailId}")
	public ResponseEntity<MailDetailsDTO> getMail(@PathVariable Long mailId) {

		return ResponseEntity.ok(mailService.getMailDetailsById(mailId));
	}
	// Get Mail
//	@GetMapping("/{mailId}")
//	public ResponseEntity<Mail> getMail(@PathVariable Long mailId) {
//
//		return ResponseEntity.ok(mailService.getMailById(mailId));
//	}

//	@GetMapping("/{mailId}")
//	public ResponseEntity<MailDetailsDTO> getMail(@PathVariable Long mailId) {
//
//		return ResponseEntity.ok(mailService.getMailById(mailId));
//	}

	// Mark as Read
//	@PutMapping("/{mailId}/read/{userId}")
//	public ResponseEntity<String> markAsRead(@PathVariable Long mailId, @PathVariable String userId) {
//
//		mailService.markAsRead(mailId, userId);
//
//		return ResponseEntity.ok("Mail marked as read");
//	}
//	

	@PostMapping("/{mailId}/reply")
	public ResponseEntity<?> reply(@PathVariable Long mailId, @RequestBody MailActionRequest request,
			HttpSession session) {

		try {

			String userId = (String) session.getAttribute("userId");

			if (userId == null) {

				return ResponseEntity.status(401).body("User not logged in");
			}

			request.setParentMailId(mailId);

			MailActionResponse response = mailService.reply(mailId, request, userId);

			return ResponseEntity.ok(response);

		} catch (Exception e) {

			e.printStackTrace();

			return ResponseEntity.badRequest().body(e.getMessage());
		}
	}

	// ============================================================
	// REPLY ALL
	// ============================================================

	@PostMapping("/{mailId}/reply-all")
	public ResponseEntity<?> replyAll(@PathVariable Long mailId, @RequestBody MailActionRequest request,
			HttpSession session) {

		try {

			String userId = (String) session.getAttribute("userId");

			if (userId == null) {

				return ResponseEntity.status(401).body("User not logged in");
			}

			request.setParentMailId(mailId);

			MailActionResponse response = mailService.replyAll(mailId, request, userId);

			return ResponseEntity.ok(response);

		} catch (Exception e) {

			e.printStackTrace();

			return ResponseEntity.badRequest().body(e.getMessage());
		}
	}

	// ============================================================
	// FORWARD
	// ============================================================

	@PostMapping("/{mailId}/forward")
	public ResponseEntity<?> forward(@PathVariable Long mailId, @RequestBody MailActionRequest request,
			HttpSession session) {

		try {

			String userId = (String) session.getAttribute("userId");

			if (userId == null) {

				return ResponseEntity.status(401).body("User not logged in");
			}

			request.setParentMailId(mailId);

			MailActionResponse response = mailService.forward(mailId, request, userId);

			return ResponseEntity.ok(response);

		} catch (Exception e) {

			e.printStackTrace();

			return ResponseEntity.badRequest().body(e.getMessage());
		}
	}

	// ============================================================
	// GENERIC ACTION
	// ============================================================

	@PostMapping("/{mailId}/action")
	public ResponseEntity<?> mailAction(@PathVariable Long mailId, @RequestBody MailActionRequest request,
			HttpSession session) {

		try {

			String userId = (String) session.getAttribute("userId");

			if (userId == null) {

				return ResponseEntity.status(401).body("User not logged in");
			}

			request.setParentMailId(mailId);

			MailActionResponse response = mailService.performMailAction(mailId, request, userId);

			return ResponseEntity.ok(response);

		} catch (Exception e) {

			e.printStackTrace();

			return ResponseEntity.badRequest().body(e.getMessage());
		}
	}

	// ============================================================
	// MARK READ
	// ============================================================

	@PutMapping("/{mailId}/read/{userId}")
	public ResponseEntity<?> markRead(@PathVariable Long mailId, @PathVariable String userId) {

		try {

			mailService.markAsRead(mailId, userId);

			return ResponseEntity.ok("Mail marked as read");

		} catch (Exception e) {

			e.printStackTrace();

			return ResponseEntity.badRequest().body(e.getMessage());
		}
	}

	// =========================================================
	// SENT MAIL - CURRENT LOGGED-IN USER
	// =========================================================
	@GetMapping("/sent")
	public ResponseEntity<?> getSentMails(HttpSession session) {

		try {

			String userId = (String) session.getAttribute("userId");

			System.out.println("=================================");
			System.out.println("GET SENT MAILS");
			System.out.println("USER ID: " + userId);
			System.out.println("=================================");

			if (userId == null || userId.trim().isEmpty()) {

				return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("User session expired. Please login again.");
			}

			List<SentMailDTO> sentMails = mailService.getSentMails(userId);

			return ResponseEntity.ok(sentMails);

		} catch (Exception e) {

			e.printStackTrace();

			return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
					.body("Failed to get sent mails: " + e.getMessage());
		}
	}

	// =========================================================
	// STAR / UNSTAR MAIL
	// =========================================================

	@PutMapping("/{mailId}/star")
	public ResponseEntity<?> toggleStar(@PathVariable Long mailId, HttpSession session) {

		try {
			String userId = (String) session.getAttribute("userId");

			if (userId == null || userId.trim().isEmpty()) {
				return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("User session expired. Please login again.");
			}

			boolean starred = mailService.toggleStar(mailId, userId);

			Map<String, Object> response = new HashMap<>();
			response.put("mailId", mailId);
			response.put("starred", starred);

			return ResponseEntity.ok(response);

		} catch (Exception e) {

			e.printStackTrace();

			return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(e.getMessage());
		}
	}

	// =========================================================
	// STARRED MAILS - CURRENT LOGGED-IN USER
	// =========================================================
	@GetMapping("/starred")
	public ResponseEntity<?> getStarredMails(HttpSession session) {

		try {

			String userId = (String) session.getAttribute("userId");

			System.out.println("=================================");
			System.out.println("GET STARRED MAILS");
			System.out.println("USER ID: " + userId);
			System.out.println("=================================");

			if (userId == null || userId.trim().isEmpty()) {

				return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("User session expired. Please login again.");
			}

			List<StarredMailDTO> starredMails = mailService.getStarredMails(userId);

			return ResponseEntity.ok(starredMails);

		} catch (Exception e) {

			e.printStackTrace();

			return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
					.body("Failed to get starred mails: " + e.getMessage());
		}
	}

	@PutMapping("/{mailId}/trash")
	public ResponseEntity<?> moveToTrash(@PathVariable Long mailId, HttpSession session) {

		try {

			String userId = (String) session.getAttribute("userId");

			if (userId == null || userId.trim().isEmpty()) {

				return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("User session expired. Please login again.");
			}

			mailService.moveToTrash(mailId, userId);

			return ResponseEntity.ok("Mail moved to trash successfully");

		} catch (Exception e) {

			e.printStackTrace();

			return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(e.getMessage());
		}
	}

	@GetMapping("/trash")
	public ResponseEntity<?> getTrashMails(HttpSession session) {

		try {

			String userId = (String) session.getAttribute("userId");

			System.out.println("=================================");

			System.out.println("GET TRASH MAILS");
			System.out.println("USER ID: " + userId);

			System.out.println("=================================");

			if (userId == null || userId.trim().isEmpty()) {

				return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("User session expired. Please login again.");
			}

			List<TrashMailDTO> trashMails = mailService.getTrashMails(userId);

			return ResponseEntity.ok(trashMails);

		} catch (Exception e) {

			e.printStackTrace();

			return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
					.body("Failed to get trash mails: " + e.getMessage());
		}
	}

	@PutMapping("/{mailId}/restore")
	public ResponseEntity<?> restoreFromTrash(@PathVariable Long mailId, HttpSession session) {

		try {

			String userId = (String) session.getAttribute("userId");

			if (userId == null || userId.trim().isEmpty()) {

				return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("User session expired. Please login again.");
			}

			mailService.restoreFromTrash(mailId, userId);

			return ResponseEntity.ok("Mail restored successfully");

		} catch (Exception e) {

			e.printStackTrace();

			return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(e.getMessage());
		}
	}

	// =========================================================
	// PERMANENTLY DELETE MAIL FROM TRASH
	// =========================================================
	@DeleteMapping("/{mailId}/permanent")
	public ResponseEntity<?> permanentlyDeleteMail(@PathVariable Long mailId, HttpSession session) {

		try {

			String userId = (String) session.getAttribute("userId");

			if (userId == null || userId.trim().isEmpty()) {

				return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("User session expired. Please login again.");
			}

			mailService.permanentlyDeleteMail(mailId, userId);

			return ResponseEntity.ok("Mail permanently deleted successfully");

		} catch (Exception e) {

			e.printStackTrace();

			return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(e.getMessage());
		}
	}

	@GetMapping("/label/{labelName}")
	public ResponseEntity<?> getMailsByLabel(@PathVariable String labelName, HttpSession session) {

		try {

			String userId = (String) session.getAttribute("userId");

			if (userId == null || userId.trim().isEmpty()) {

				return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("User session expired. Please login again.");
			}

			List<InboxMailDTO> mails = mailService.getMailsByLabel(labelName, userId);

			return ResponseEntity.ok(mails);

		} catch (Exception e) {

			e.printStackTrace();

			return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
					.body("Failed to get mails for label: " + e.getMessage());
		}
	}

	// =========================================================
	// OPEN / DOWNLOAD MAIL ATTACHMENT
	// =========================================================
	
	@GetMapping("/attachment/{attachmentId}/download")
	public ResponseEntity<?> getAttachment(@PathVariable Long attachmentId) {

		try {

			MailAttachment attachment = mailAttachmentRepository.findById(attachmentId)
					.orElseThrow(() -> new RuntimeException("Attachment not found: " + attachmentId));

			Resource resource = mailService.getAttachment(attachmentId);

			String fileName = attachment.getFileName();

			if (fileName == null || fileName.trim().isEmpty()) {
				fileName = "attachment";
			}

			String contentType = attachment.getFileType();

			if (contentType == null || contentType.trim().isEmpty()) {
				contentType = MediaType.APPLICATION_OCTET_STREAM_VALUE;
			}

			String encodedFileName = URLEncoder
					.encode(fileName, StandardCharsets.UTF_8)
					.replace("+", "%20");

			return ResponseEntity.ok()
					.contentType(MediaType.parseMediaType(contentType))
					.header(
							HttpHeaders.CONTENT_DISPOSITION,
							"attachment; filename*=UTF-8''" + encodedFileName
					)
					.body(resource);

		} catch (Exception e) {
			e.printStackTrace();

			return ResponseEntity.status(HttpStatus.NOT_FOUND)
					.body("Attachment not found: " + e.getMessage());
		}
	}


	// =========================================================
	// PREVIEW MAIL ATTACHMENT
	// =========================================================

	@GetMapping("/attachment/{attachmentId}")
	public ResponseEntity<?> previewAttachment(
	        @PathVariable Long attachmentId) {

	    try {

	        MailAttachment attachment = mailAttachmentRepository
	                .findById(attachmentId)
	                .orElseThrow(() ->
	                        new RuntimeException(
	                                "Attachment not found: " + attachmentId
	                        ));

	        Resource resource = mailService.getAttachment(attachmentId);

	        String fileName = attachment.getFileName();

	        if (fileName == null || fileName.trim().isEmpty()) {
	            fileName = "attachment";
	        }

	        String contentType = attachment.getFileType();

	        if (contentType == null || contentType.trim().isEmpty()) {
	            contentType = MediaType.APPLICATION_OCTET_STREAM_VALUE;
	        }

	        String encodedFileName = URLEncoder
	                .encode(fileName, StandardCharsets.UTF_8)
	                .replace("+", "%20");

	        return ResponseEntity.ok()
	                .contentType(MediaType.parseMediaType(contentType))
	                .header(
	                        HttpHeaders.CONTENT_DISPOSITION,
	                        "inline; filename*=UTF-8''" + encodedFileName
	                )
	                .body(resource);

	    } catch (Exception e) {

	        e.printStackTrace();

	        return ResponseEntity
	                .status(HttpStatus.NOT_FOUND)
	                .body("Attachment not found: " + e.getMessage());
	    }
	}
	
	@GetMapping("/{mailId}/thread")
	public ResponseEntity<?> getThreadMessages(
	        @PathVariable Long mailId,
	        HttpSession session) {

	    try {
	        // Get logged-in user
	        String userId = (String) session.getAttribute("userId");

	        if (userId == null || userId.trim().isEmpty()) {
	            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
	                    .body(Map.of(
	                            "success", false,
	                            "message", "User not logged in"
	                    ));
	        }

	        // Fetch all messages in the thread
	        List<Mail> messages = mailService.getThreadMessages(mailId);

			List<Map<String, Object>> threadData = new ArrayList<>();

			for (Mail mail : messages) {
				Map<String, Object> messageData = new LinkedHashMap<>();

				// Preserve the existing Mail entity fields.
				ObjectMapper mapper = new ObjectMapper()
						.registerModule(new JavaTimeModule());

				Map<String, Object> mailFields = mapper.convertValue(
						mail,
						new com.fasterxml.jackson.core.type.TypeReference<
								Map<String, Object>>() {}
				);

				messageData.putAll(mailFields);

				// Retrieve attachments belonging to THIS message only.
				List<MailAttachment> attachmentEntities =
						mailAttachmentRepository.findByMailId(mail.getId());

				List<Map<String, Object>> attachmentData = new ArrayList<>();

				for (MailAttachment attachment : attachmentEntities) {
					Map<String, Object> item = new LinkedHashMap<>();

					item.put("id", attachment.getId());
					item.put("attachmentId", attachment.getId());
					item.put("fileName", attachment.getFileName());
					item.put("fileType", attachment.getFileType());
					item.put("fileExtension", attachment.getFileExtension());
					item.put("fileSize", attachment.getFileSize());
					item.put("attachmentType", attachment.getAttachmentType());
					item.put("repositoryDocuments",
							attachment.getRepositoryDocumentId());
					item.put("linkedDocuments",
							attachment.getLinkedDocumentId());

					attachmentData.add(item);
				}

				messageData.put("attachments", attachmentData);
				threadData.add(messageData);
			}

	        return ResponseEntity.ok(Map.of(
                "success", true,
                "message", "Thread messages retrieved successfully",
                "data", threadData
        ));

	    } catch (RuntimeException e) {
	        return ResponseEntity.status(HttpStatus.NOT_FOUND)
	                .body(Map.of(
	                        "success", false,
	                        "message", e.getMessage()
	                ));

	    } catch (Exception e) {
	        e.printStackTrace();

	        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
	                .body(Map.of(
	                        "success", false,
	                        "message", "Failed to retrieve thread messages"
	                ));
	    }
	}
	

	@GetMapping("/recipients/search")
	public ResponseEntity<?> searchRecipients(
	        @RequestParam("q") String query,
	        HttpSession session) {

	    String loggedInUserId = (String) session.getAttribute("userId");

	    if (loggedInUserId == null || loggedInUserId.trim().isEmpty()) {
	        return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
	                .body("User session expired. Please login again.");
	    }

	    if (query == null || query.trim().length() < 2) {
	        return ResponseEntity.ok(List.of());
	    }

	    String searchText = query.trim().toLowerCase();

	    List<Map<String, String>> results = loginRepository.findAll()
	            .stream()
	            .filter(user -> {
	                String username = user.getUserName();
	                String userId = user.getUserId();
	                String email = user.getEmailId();

	                return (username != null
	                        && username.toLowerCase().contains(searchText))
	                    || (userId != null
	                        && userId.toLowerCase().contains(searchText))
	                    || (email != null
	                        && email.toLowerCase().contains(searchText));
	            })
	            .collect(Collectors.toMap(
	                    User::getUserId,
	                    user -> user,
	                    (existing, duplicate) -> existing,
	                    LinkedHashMap::new
	            ))
	            .values()
	            .stream()
	            .limit(10)
	            .map(user -> {
	                Map<String, String> item = new HashMap<>();

	                item.put("userId", user.getUserId());
	                item.put("username", user.getUserName());
	                item.put("emailId", user.getEmailId());

	                return item;
	            })
	            .collect(Collectors.toList());

	    return ResponseEntity.ok(results);
	}
	

	@GetMapping("/recipients/by-contract")
	public ResponseEntity<?> getRecipientsByContract(
	        @RequestParam("contractShortName") String contractShortName,
	        HttpSession session) {

	    String loggedInUserId = (String) session.getAttribute("userId");

	    if (loggedInUserId == null || loggedInUserId.isBlank()) {
	        return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
	                .body("User session expired. Please login again.");
	    }

	    if (contractShortName == null || contractShortName.isBlank()) {
	        return ResponseEntity.badRequest()
	                .body("Contract short name is required.");
	    }

	    try {
	        List<Contract> recipients =
	                contractRepo.findRecipientsByContractShortName(
	                        contractShortName.trim()
	                );

	        return ResponseEntity.ok(recipients);

	    } catch (Exception e) {
	        e.printStackTrace();
	        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
	                .body("Failed to fetch contract recipients.");
	    }
	}
}
