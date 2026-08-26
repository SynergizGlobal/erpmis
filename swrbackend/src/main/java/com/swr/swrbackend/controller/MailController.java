package com.swr.swrbackend.controller;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import com.swr.swrbackend.DTO.CreateMailRequest;
import com.swr.swrbackend.DTO.DirectSendMailRequest;
import com.swr.swrbackend.DTO.InboxMailDTO;
import com.swr.swrbackend.DTO.MailDetailsDTO;
import com.swr.swrbackend.DTO.SendMailRequest;
import com.swr.swrbackend.entity.Mail;
import com.swr.swrbackend.entity.MailRecipient;
import com.swr.swrbackend.service.MailService;

import jakarta.servlet.http.HttpSession;

@RestController
@RequestMapping("/api/mail")
public class MailController {

	@Autowired
	private MailService mailService;

	// Save Draft
	@PostMapping(value = "/draft", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
	public ResponseEntity<?> saveDraft(@RequestPart("mailData") String mailDataJson,
			@RequestPart(value = "files", required = false) List<MultipartFile> files, HttpSession session) {

		try {

			String userId = (String) session.getAttribute("userId");

			System.out.println("=================================");
			System.out.println("SAVE DRAFT");
			System.out.println("USER ID       : " + userId);
			System.out.println("FILES NULL    : " + (files == null));
			System.out.println("FILES COUNT   : " + (files == null ? 0 : files.size()));
			System.out.println("MAIL DATA     : " + mailDataJson);
			System.out.println("=================================");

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
	@GetMapping("/sent/{userId}")
	public ResponseEntity<List<Mail>> getSentMails(@PathVariable String userId) {

		return ResponseEntity.ok(mailService.getSentMails(userId));
	}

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
	public ResponseEntity<MailDetailsDTO> getMail(
	        @PathVariable Long mailId) {

	    return ResponseEntity.ok(
	        mailService.getMailDetailsById(mailId)
	    );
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
	@PutMapping("/{mailId}/read/{userId}")
	public ResponseEntity<String> markAsRead(@PathVariable Long mailId, @PathVariable String userId) {

		mailService.markAsRead(mailId, userId);

		return ResponseEntity.ok("Mail marked as read");
	}

}
