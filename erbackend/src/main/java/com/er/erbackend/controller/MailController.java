package com.er.erbackend.controller;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import java.util.Objects;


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
import com.er.erbackend.DTO.Contract;
import com.er.erbackend.DTO.CreateMailRequest;
import com.er.erbackend.DTO.DirectSendMailRequest;
import com.er.erbackend.DTO.InboxMailDTO;
import com.er.erbackend.DTO.MailActionRequest;
import com.er.erbackend.DTO.MailActionResponse;
import com.er.erbackend.DTO.MailDetailsDTO;
import com.er.erbackend.DTO.MailThreadMessageDTO;
import com.er.erbackend.DTO.SendMailRequest;
import com.er.erbackend.entity.Mail;
import com.er.erbackend.entity.MailAttachment;
import com.er.erbackend.entity.MailRecipient;
import com.er.erbackend.entity.User;
import com.er.erbackend.repo.ContractRepository;
import com.er.erbackend.repo.IContractRepo;
import com.er.erbackend.repo.LoginRepository;
import com.er.erbackend.repo.MailAttachmentRepository;
import com.er.erbackend.repo.MailRecipientRepository;
import com.er.erbackend.repo.UserDao;
import com.er.erbackend.service.MailService;
import com.er.erbackend.DTO.SentMailDTO;
import com.er.erbackend.DTO.StarredMailDTO;
import com.er.erbackend.DTO.TrashMailDTO;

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

	@Autowired
	private com.er.erbackend.repo.MailRepository mailRepository;

	@Autowired
	private UserDao userDao;

	
	private MailActionRequest parseMailActionRequest(String mailDataJson) {
	    try {
	        ObjectMapper mapper = new ObjectMapper();

	        mapper.registerModule(new JavaTimeModule());

	        return mapper.readValue(
	                mailDataJson,
	                MailActionRequest.class
	        );

	    } catch (Exception e) {
	        throw new RuntimeException(
	                "Failed to parse mail request: " + e.getMessage(), e
	        );
	    }
	}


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

				System.out.println("========== MAIL ATTACHMENT DEBUG ==========");
				System.out.println("Endpoint: saveDraft");
				System.out.println("Files list is null: " + (files == null));

				if (files != null) {
					System.out.println("Files received: " + files.size());

					for (MultipartFile file : files) {
						if (file != null) {
							System.out.println(
								"File: " + file.getOriginalFilename()
								+ ", size: " + file.getSize()
								+ ", empty: " + file.isEmpty()
							);
						}
					}
				}

				System.out.println("============================================");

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
	public ResponseEntity<String> generateReference(
	        HttpSession session,
			@RequestParam String contractShortName,
	        @RequestParam String contractId,
	        @RequestParam String recipientUserId) {

	    Object userIdObject = session.getAttribute("userId");

	    if (userIdObject == null) {
	        return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
	                .body("User session has expired. Please log in again.");
	    }

	    String senderUserId = userIdObject.toString();

	    String reference = mailService.generateReferenceId(
				contractShortName,
	            contractId,
	            senderUserId,
	            recipientUserId
	    );

	    return ResponseEntity.ok(reference);
	}
//@GetMapping("/generate-reference")
//public ResponseEntity<String> generateReference(HttpSession session,
//        @RequestParam String contractShortName) {
//
//    Object userIdObject = session.getAttribute("userId");
//
//    if (userIdObject == null) {
//        return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
//                .body("User session has expired. Please log in again.");
//    }
//
//    String senderUserId = userIdObject.toString();
//
//    String reference = mailService.generateReferenceId(
//            contractShortName,
//            senderUserId
//    );
//
//    return ResponseEntity.ok(reference);
//}

	
	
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

			if (loggedInUserId == null || loggedInUserId.trim().isEmpty()) {

				return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("User session expired. Please login again.");
			}

			if (files != null) {
					System.out.println("Files received: " + files.size());

					for (MultipartFile file : files) {
						if (file != null) {
							System.out.println(
								"File: " + file.getOriginalFilename()
								+ ", size: " + file.getSize()
								+ ", empty: " + file.isEmpty()
							);
						}
					}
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

	private String getUserDisplayName(String userId) {
		if (userId == null || userId.isBlank()) {
			return "—";
		}

		return userDao.findById(userId)
				.map(user -> {
					String userName = user.getUserName();

					if (userName == null || userName.isBlank()) {
						return userId;
					}

					return userName + " (" + userId + ")";
				})
				.orElse(userId);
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

				System.out.println("Dashboard user: " + userId
						+ " | Inbox: " + inbox.size()
						+ " | Sent: " + sent.size());

				List<Map<String, Object>> rows = new ArrayList<>();
				LocalDate today = LocalDate.now();


				for (SentMailDTO mail : sent) {

					Mail originalMail = mailRepository.findById(mail.getId()).orElse(null);


					if (originalMail != null
							&& originalMail.getParentMailId() != null
							&& !Boolean.TRUE.equals(originalMail.getRequiredResponse())) {
						continue;
					}

					List<MailRecipient> recipients =
							mailRecipientRepository.findByMailId(mail.getId());

					Mail replyMail = mailRepository
							.findByParentMailIdOrderByCreatedAtDesc(mail.getId())
							.stream()
							.filter(reply -> Boolean.FALSE.equals(reply.getDraft()))
							.filter(reply -> reply.getSenderId() != null
									&& !reply.getSenderId().equals(userId))
							.findFirst()
							.orElse(null);

					boolean replied = replyMail != null
							|| recipients.stream()
									.anyMatch(r -> Boolean.TRUE.equals(r.getReplied()));

					LocalDateTime replyTime = null;

					if (replyMail != null) {
						replyTime = replyMail.getSentAt() != null
								? replyMail.getSentAt()
								: replyMail.getCreatedAt();
					}

					if (replyTime == null) {
						replyTime = recipients.stream()
								.map(MailRecipient::getRepliedAt)
								.filter(Objects::nonNull)
								.max(LocalDateTime::compareTo)
								.orElse(null);
					}

					String dueDate = dashboardDate(mail.getTargetResponseDate());
					String status = dashboardStatus(
							mail.getRequiredResponse(), replied, dueDate, today);

					List<String> to = mail.getToUserIds() != null
							? mail.getToUserIds()
							: new ArrayList<>();

					String recipientNames = to.stream()
							.map(this::getUserDisplayName)
							.collect(Collectors.joining(", "));

					if (recipientNames.isBlank()) {
						recipientNames = "—";
					}

					Map<String, Object> row = new HashMap<>();
					row.put("id", mail.getId());
					row.put("mailId", mail.getId());
					row.put("mailType", "SENT");

					row.put("contract", dashboardText(
							originalMail != null
									? originalMail.getContractShortName()
									: null));

					row.put("contractor",
							mailService.getUserAndOrganizationDisplayName(userId));

					row.put("mailNo", dashboardText(
							mail.getReferenceId(), "#MAIL-" + mail.getId()));
					row.put("reference", dashboardText(
							mail.getCorrespondenceLetterNo(), "—"));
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
					row.put("replyMailNo", replyMail != null
							? dashboardText(replyMail.getReferenceId(),
									"#MAIL-" + replyMail.getId())
							: "—");
					row.put("replyReference", replyMail != null
							? dashboardText(replyMail.getCorrespondenceLetterNo(), "")
							: "");
					row.put("replyDate", replyTime != null
							? dashboardDate(replyTime)
							: "");
					row.put("status", status);

					rows.add(row);
				}


				for (InboxMailDTO mail : inbox) {

					Long mailId = mail.getMailId() != null
							? mail.getMailId()
							: mail.getId();

					// FIX 3: skip a reply only when it does NOT require a response.
					if (mail.getParentMailId() != null
							&& !Boolean.TRUE.equals(mail.getRequiredResponse())) {
						continue;
					}

					Mail originalMail = mailRepository.findById(mailId).orElse(null);

					Mail replyMail = mailRepository
							.findByParentMailIdOrderByCreatedAtDesc(mailId)
							.stream()
							.filter(reply -> Boolean.FALSE.equals(reply.getDraft()))
							.filter(reply -> reply.getSenderId() != null
									&& reply.getSenderId().equals(userId))
							.findFirst()
							.orElse(null);

					boolean replied = mail.isReplied();
					String dueDate = dashboardDate(mail.getTargetResponseDate());

					String status = dashboardStatus(
							mail.getRequiredResponse(), replied, dueDate, today);

					Map<String, Object> row = new HashMap<>();
					row.put("id", mailId);
					row.put("mailId", mailId);
					row.put("mailType", "INBOX");
					row.put("contract", dashboardText(
							originalMail != null
									? originalMail.getContractShortName()
									: null));

					String senderId = originalMail != null
							? originalMail.getSenderId()
							: null;

					Object contractorValue =
							mailService.getUserAndOrganizationDisplayName(senderId);

					String contractorName = contractorValue != null
							? contractorValue.toString()
							: "—";

					row.put("contractor", contractorName);

					row.put("mailNo", dashboardText(mail.getReferenceId(),
							"#MAIL-" + mailId));
					row.put("reference", dashboardText(mail.getCorrespondenceLetterNo(), "—"));
					row.put("subject", dashboardText(mail.getSubject()));
					row.put("date", dashboardDate(
							mail.getSentAt() != null
									? mail.getSentAt()
									: mail.getCreatedAt()));
					row.put("replyRequired",
							Boolean.TRUE.equals(mail.getRequiredResponse()) ? "Yes" : "No");
					row.put("dueDate", dueDate);
					row.put("person", getUserDisplayName(senderId));
					row.put("designation", "");
					row.put("replied", replied ? "Yes"
							: Boolean.TRUE.equals(mail.getRequiredResponse()) ? "No" : "—");
					row.put("replyMailNo", replyMail != null
							? dashboardText(replyMail.getReferenceId(), "#MAIL-" + replyMail.getId())
							: "—");
					row.put("replyReference", replyMail != null
							? dashboardText(replyMail.getCorrespondenceLetterNo(), "")
							: "");

					LocalDateTime replyDateTime = null;

					if (replyMail != null) {
						replyDateTime = replyMail.getSentAt() != null
								? replyMail.getSentAt()
								: replyMail.getCreatedAt();
					}

					if (replyDateTime == null && mail.getRepliedAt() != null) {
						replyDateTime = mail.getRepliedAt();
					}

					row.put("replyDate", replyDateTime != null
							? dashboardDate(replyDateTime)
							: "");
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

	
@PostMapping(
    value = "/{mailId}/reply",
    consumes = MediaType.MULTIPART_FORM_DATA_VALUE
)
public ResponseEntity<?> reply(
        @PathVariable Long mailId,
        @RequestPart("mailData") String mailDataJson,
        @RequestPart(value = "files", required = false)
        List<MultipartFile> files,
        HttpSession session) {

    try {
        String userId = (String) session.getAttribute("userId");

        if (userId == null || userId.isBlank()) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body("User not logged in");
        }

        MailActionRequest request =
                parseMailActionRequest(mailDataJson);
        request.setParentMailId(mailId);

        MailActionResponse response =
                mailService.reply(mailId, request, userId, files);

        return ResponseEntity.ok(response);

    } catch (Exception e) {
        e.printStackTrace();
        return ResponseEntity.badRequest().body(e.getMessage());
    }
}

@PostMapping(
    value = "/{mailId}/reply-all",
    consumes = MediaType.MULTIPART_FORM_DATA_VALUE
)
public ResponseEntity<?> replyAll(
        @PathVariable Long mailId,
        @RequestPart("mailData") String mailDataJson,
        @RequestPart(value = "files", required = false)
        List<MultipartFile> files,
        HttpSession session) {

    try {
        String userId = (String) session.getAttribute("userId");

        if (userId == null || userId.isBlank()) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body("User not logged in");
        }

        MailActionRequest request =
                parseMailActionRequest(mailDataJson);
        request.setParentMailId(mailId);

        MailActionResponse response =
                mailService.replyAll(mailId, request, userId, files);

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

	
	@PutMapping("/{mailId}/unread/{userId}")
	public ResponseEntity<?> markUnread(
			@PathVariable Long mailId,
			@PathVariable String userId) {
		try {
			mailService.markAsUnread(mailId, userId);
			return ResponseEntity.ok("Mail marked as unread");
		} catch (Exception e) {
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
	public ResponseEntity<?> getAttachment(@PathVariable Long attachmentId, HttpSession session) {

		try {

			String userId = (String) session.getAttribute("userId");

			if (userId == null || userId.isBlank()) {
				return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
						.body("User session expired");
			}

			MailAttachment attachment = mailAttachmentRepository.findById(attachmentId)
					.orElseThrow(() -> new RuntimeException("Attachment not found: " + attachmentId));

			Resource resource = mailService.getAttachment(attachmentId, userId);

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

		} catch (SecurityException e) {
				return ResponseEntity.status(HttpStatus.FORBIDDEN)
						.body("Access denied");

			} catch (IllegalArgumentException e) {
				return ResponseEntity.status(HttpStatus.NOT_FOUND)
						.body("Attachment not found");

			} catch (Exception e) {
				e.printStackTrace();
				return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
						.body("Unable to retrieve attachment");
			}
	}


	// =========================================================
	// PREVIEW MAIL ATTACHMENT
	// =========================================================

	@GetMapping("/attachment/{attachmentId}")
	public ResponseEntity<?> previewAttachment(
	        @PathVariable Long attachmentId, HttpSession session) {

	    try {

			String userId = (String) session.getAttribute("userId");

			if (userId == null || userId.isBlank()) {
				return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
						.body("User session expired");
			}

	        MailAttachment attachment = mailAttachmentRepository
	                .findById(attachmentId)
	                .orElseThrow(() ->
	                        new RuntimeException(
	                                "Attachment not found: " + attachmentId
	                        ));

	        Resource resource = mailService.getAttachment(attachmentId, userId);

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

	    } catch (SecurityException e) {
			return ResponseEntity.status(HttpStatus.FORBIDDEN)
					.body("Access denied");

		} catch (IllegalArgumentException e) {
			return ResponseEntity.status(HttpStatus.NOT_FOUND)
					.body("Attachment not found");

		} catch (Exception e) {
			e.printStackTrace();
			return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
					.body("Unable to retrieve attachment");
		}
	}
	
//	@GetMapping("/{mailId}/thread")
//	public ResponseEntity<?> getThreadMessages(
//	        @PathVariable Long mailId,
//	        HttpSession session) {
//
//	    try {
//	        // Get logged-in user
//	        String userId = (String) session.getAttribute("userId");
//
//	        if (userId == null || userId.trim().isEmpty()) {
//	            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
//	                    .body(Map.of(
//	                            "success", false,
//	                            "message", "User not logged in"
//	                    ));
//	        }
//
//	        // Fetch all messages in the thread
//	        List<Mail> messages = mailService.getThreadMessages(mailId);
//
//			List<Map<String, Object>> threadData = new ArrayList<>();
//
//			for (Mail mail : messages) {
//				Map<String, Object> messageData = new LinkedHashMap<>();
//
//				// Preserve the existing Mail entity fields.
//				ObjectMapper mapper = new ObjectMapper()
//						.registerModule(new JavaTimeModule());
//
//				Map<String, Object> mailFields = mapper.convertValue(
//						mail,
//						new com.fasterxml.jackson.core.type.TypeReference<
//								Map<String, Object>>() {}
//				);
//
//				messageData.putAll(mailFields);
//
//				// Retrieve attachments belonging to THIS message only.
//				List<MailAttachment> attachmentEntities =
//						mailAttachmentRepository.findByMailId(mail.getId());
//
//				List<Map<String, Object>> attachmentData = new ArrayList<>();
//
//				for (MailAttachment attachment : attachmentEntities) {
//					Map<String, Object> item = new LinkedHashMap<>();
//
//					item.put("id", attachment.getId());
//					item.put("attachmentId", attachment.getId());
//					item.put("fileName", attachment.getFileName());
//					item.put("fileType", attachment.getFileType());
//					item.put("fileExtension", attachment.getFileExtension());
//					item.put("fileSize", attachment.getFileSize());
//					item.put("attachmentType", attachment.getAttachmentType());
//					item.put("repositoryDocuments",
//							attachment.getRepositoryDocumentId());
//					item.put("linkedDocuments",
//							attachment.getLinkedDocumentId());
//
//					attachmentData.add(item);
//				}
//
//				messageData.put("attachments", attachmentData);
//				threadData.add(messageData);
//			}
//
//	        return ResponseEntity.ok(Map.of(
//                "success", true,
//                "message", "Thread messages retrieved successfully",
//                "data", threadData
//        ));
//
//	    } catch (RuntimeException e) {
//	        return ResponseEntity.status(HttpStatus.NOT_FOUND)
//	                .body(Map.of(
//	                        "success", false,
//	                        "message", e.getMessage()
//	                ));
//
//	    } catch (Exception e) {
//	        e.printStackTrace();
//
//	        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
//	                .body(Map.of(
//	                        "success", false,
//	                        "message", "Failed to retrieve thread messages"
//	                ));
//	    }
//	}
//	
	
	
	@GetMapping("/{mailId}/thread")
	public ResponseEntity<?> getThreadMessages(
	        @PathVariable Long mailId,
	        HttpSession session) {

	    try {
	        String userId = (String) session.getAttribute("userId");

	        if (userId == null || userId.trim().isEmpty()) {
	            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
	                    .body(Map.of(
	                            "success", false,
	                            "message", "User not logged in"
	                    ));
	        }

	        List<MailThreadMessageDTO> messages =
	                mailService.getThreadMessages(mailId);

	        List<Map<String, Object>> threadData = new ArrayList<>();

	        ObjectMapper mapper = new ObjectMapper()
	                .registerModule(new JavaTimeModule());

	        for (MailThreadMessageDTO message : messages) {

	            Map<String, Object> messageData = mapper.convertValue(
	                    message,
	                    new com.fasterxml.jackson.core.type.TypeReference<
	                            Map<String, Object>>() {}
	            );

	            // Fetch attachments belonging to this thread message.
	            List<MailAttachment> attachmentEntities =
	                    mailAttachmentRepository
	                            .findByThreadMessageId(message.getId());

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
