package com.swr.swrbackend.controller;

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

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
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
import com.swr.swrbackend.repo.LoginRepository;
import com.swr.swrbackend.repo.MailAttachmentRepository;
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
	public ResponseEntity<String> generateReference() {

		String reference = mailService.generateReferenceId();

		return ResponseEntity.ok(reference);
	}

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

			String encodedFileName = URLEncoder.encode(fileName, StandardCharsets.UTF_8).replace("+", "%20");

			return ResponseEntity.ok().contentType(MediaType.parseMediaType(contentType))
					.header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename*=UTF-8''" + encodedFileName)
					.body(resource);

		} catch (Exception e) {

			e.printStackTrace();

			return ResponseEntity.status(HttpStatus.NOT_FOUND).body("Attachment not found: " + e.getMessage());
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

	        return ResponseEntity.ok(Map.of(
	                "success", true,
	                "message", "Thread messages retrieved successfully",
	                "data", messages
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
	

}
