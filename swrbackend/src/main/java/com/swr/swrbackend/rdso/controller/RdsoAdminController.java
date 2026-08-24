package com.swr.swrbackend.rdso.controller;

import java.util.List;
import java.util.Map;

import jakarta.servlet.http.HttpSession;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.http.MediaType;
import com.swr.swrbackend.rdso.entity.RdsoCrawlerRun;
import com.swr.swrbackend.rdso.dto.CreateRdsoDocumentRequest;
import com.swr.swrbackend.rdso.dto.RdsoImportRequest;
import com.swr.swrbackend.rdso.service.RdsoLibraryService;
import com.swr.swrbackend.rdso.service.*;

@RestController
@RequestMapping("/api/rdso/admin")
public class RdsoAdminController {
	private final RdsoAuthorizationService auth;
	private final RdsoCrawlerService crawler;
	private final RdsoLibraryService library;
	private final RdsoAuditService audit;

	public RdsoAdminController(RdsoAuthorizationService auth, RdsoCrawlerService crawler, RdsoLibraryService library,
			RdsoAuditService audit) {
		this.auth = auth;
		this.crawler = crawler;
		this.library = library;
		this.audit = audit;
	}

	@PostMapping("/crawl")
	public ResponseEntity<RdsoCrawlerRun> runCrawler(HttpSession s) {
		var user = auth.requireItAdmin(s);
		audit.record(user.getUserId(), "manual_crawl", "crawler_run", null, Map.of());
		return ResponseEntity.accepted().body(crawler.queue(user.getUserId(), "MANUAL"));
	}

	@GetMapping("/crawl/runs")
	public List<RdsoCrawlerRun> status(HttpSession s) {
		auth.requireItAdmin(s);
		return crawler.recentRuns();
	}

	@GetMapping("/crawl/runs/{id}/logs")
	public ResponseEntity<String> logs(@PathVariable Long id, HttpSession s) {
		auth.requireItAdmin(s);
		return ResponseEntity.ok(crawler.get(id).getLogTail() == null ? "" : crawler.get(id).getLogTail());
	}

	@PostMapping("/import-catalog")
	public ResponseEntity<?> importCatalog(@RequestBody(required = false) RdsoImportRequest request, HttpSession s) {
		var user = auth.requireItAdmin(s);
		if (request == null)
			request = new RdsoImportRequest(null);
		audit.record(user.getUserId(), "catalog_import", "catalog", request.catalogJson(), java.util.Map.of());
		return ResponseEntity.ok(crawler.importCatalog(request.catalogJson()));
	}

	@PostMapping("/documents")
	public ResponseEntity<?> createDocument(@RequestBody CreateRdsoDocumentRequest request, HttpSession s) {
		var user = auth.requireItAdmin(s);
		return ResponseEntity.status(org.springframework.http.HttpStatus.CREATED)
				.body(library.createDocument(request, user.getUserId()));
	}

	@PostMapping(value = "/documents", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
	public ResponseEntity<?> uploadDocument(@RequestParam String drawingKey, @RequestParam String name,
			@RequestParam String sourceUrl, @RequestParam Long subheadId,
			@RequestParam(required = false) String description, @RequestPart("file") MultipartFile file,
			HttpSession s) {
		var user = auth.requireItAdmin(s);
		var request = new CreateRdsoDocumentRequest(drawingKey, name, description, subheadId, sourceUrl, null,
				file == null ? null : file.getOriginalFilename());
		return ResponseEntity.status(org.springframework.http.HttpStatus.CREATED)
				.body(library.createDocument(request, file, user.getUserId()));
	}
}
