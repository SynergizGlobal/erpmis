package com.swr.swrbackend.rdso.controller;

import java.time.LocalDate;
import java.util.List;
import jakarta.servlet.http.HttpSession;
import org.springframework.core.io.Resource;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import com.swr.swrbackend.rdso.dto.*;
import com.swr.swrbackend.rdso.service.*;

@RestController
@RequestMapping("/api/rdso")
public class RdsoLibraryController {
	private final RdsoAuthorizationService auth;
	private final RdsoLibraryService library;
	private final RdsoStorageService storage;
	private final RdsoMailService mail;

	public RdsoLibraryController(RdsoAuthorizationService auth, RdsoLibraryService library, RdsoStorageService storage,
			RdsoMailService mail) {
		this.auth = auth;
		this.library = library;
		this.storage = storage;
		this.mail = mail;
	}

	@GetMapping("/categories")
	public List<RdsoCategoryDto> categories(HttpSession s) {
		auth.requireAuthenticated(s);
		return library.listCategories();
	}

	@GetMapping("/categories/{id}/subheads")
	public List<RdsoSubheadDto> subheads(@PathVariable Long id, HttpSession s) {
		auth.requireAuthenticated(s);
		return library.listSubheads(id);
	}

	@GetMapping("/subheads/{id}/drawings")
	public List<RdsoDrawingDto> drawings(@PathVariable Long id, HttpSession s) {
		auth.requireAuthenticated(s);
		return library.listDrawings(id);
	}

	@GetMapping("/drawings/search")
	public List<RdsoDrawingDto> searchDrawings(@RequestParam(required = false) String q,
			@RequestParam(required = false) Long categoryId, HttpSession s) {
		auth.requireAuthenticated(s);
		return library.searchDrawings(q, categoryId);
	}

	@GetMapping("/drawings/register")
	public RdsoDrawingPageDto drawingRegister(@RequestParam(required = false) String q,
			@RequestParam(required = false) Long categoryId, @RequestParam(required = false) String status,
			@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
			@RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "8") int size, HttpSession s) {
		auth.requireAuthenticated(s);
		return library.drawingRegister(q, categoryId, status, date, page, size);
	}

	@GetMapping("/drawings/{id}/files")
	public List<RdsoFileDto> files(@PathVariable Long id, HttpSession s) {
		auth.requireAuthenticated(s);
		return library.listCurrentFiles(id);
	}

	@GetMapping("/drawings/{drawingId}/posts")
	public List<RdsoPostDto> posts(@PathVariable Long drawingId, @RequestParam(required = false) String type,
			HttpSession s) {
		auth.requireAuthenticated(s);
		return library.listPosts(drawingId, type);
	}

	@PostMapping("/posts")
	public RdsoPostDto createPost(@RequestBody CreateRdsoPostRequest request, HttpSession s) {
		var user = auth.requireAuthenticated(s);
		return library.createPost(request, user.getUserId());
	}

	@GetMapping("/files/{id}/view")
	public ResponseEntity<Resource> view(@PathVariable Long id, HttpSession s) {
		var user = auth.requireAuthenticated(s);
		var file = library.getFile(id);
		library.auditFileAccess(user.getUserId(), id, "view");
		return storage.open(file, false);
	}

	@GetMapping("/files/{id}/download")
	public ResponseEntity<Resource> download(@PathVariable Long id, HttpSession s) {
		var user = auth.requireAuthenticated(s);
		var file = library.getFile(id);
		library.auditFileAccess(user.getUserId(), id, "download");
		return storage.open(file, true);
	}

	@PostMapping("/files/{id}/send-mail")
	public ResponseEntity<Void> sendMail(@PathVariable Long id, @RequestBody SendRdsoMailRequest request,
			HttpSession s) {
		if (request.recipient() == null || !request.recipient().matches("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$")) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Valid recipient email is required");
		}
		var user = auth.requireAuthenticated(s);
		var file = library.getFile(id);
		mail.send(file, request.recipient(), request.message(), user.getUserId());
		library.auditFileAccess(user.getUserId(), id, "send_mail");
		return ResponseEntity.accepted().build();
	}
}
