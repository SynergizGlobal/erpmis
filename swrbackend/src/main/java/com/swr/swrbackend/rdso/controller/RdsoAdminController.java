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
	public ResponseEntity<?> runCrawler(HttpSession s) {
		var user = auth.requireItAdmin(s);
		audit.record(user.getUserId(), "manual_crawl", "crawler_run", null, Map.of());
		try {
			return ResponseEntity.accepted().body(crawler.queue(user.getUserId(), "MANUAL"));
		} catch (IllegalStateException alreadyActive) {
			// queue() throws this when a run is already QUEUED/RUNNING - map it to 409
			// so the frontend's "a crawler run is already active" message actually shows
			// instead of the generic failure toast (it previously fell through as a 500).
			return ResponseEntity.status(409).body(alreadyActive.getMessage());
		}
	}

	/**
	 * Cancels the currently active run, if {@code id} matches it. The crawl
	 * unwinds at its next loop checkpoint and is marked CANCELLED, freeing the
	 * single-run lock so a new crawl can be queued right away.
	 */
	@PostMapping("/crawl/runs/{id}/cancel")
	public ResponseEntity<?> cancelCrawl(@PathVariable Long id, HttpSession s) {
		var user = auth.requireItAdmin(s);
		boolean cancelled = crawler.cancel(id);
		if (!cancelled)
			return ResponseEntity.status(409).body("Run #" + id + " is not the currently active run");
		audit.record(user.getUserId(), "cancel_crawl", "crawler_run", String.valueOf(id), Map.of());
		return ResponseEntity.accepted().build();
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

	/** CSV of every file that permanently failed to download during this run (drawing id/key, url, reason). */
	@GetMapping("/crawl/runs/{id}/failed-files")
	public ResponseEntity<String> failedFiles(@PathVariable Long id, HttpSession s) {
		auth.requireItAdmin(s);
		return ResponseEntity.ok().contentType(MediaType.parseMediaType("text/csv"))
				.header("Content-Disposition", "attachment; filename=\"failed-files-run-" + id + ".csv\"")
				.body(crawler.getFailedFilesCsv(id));
	}

	@PostMapping("/import-catalog")
	public ResponseEntity<?> importCatalog(@RequestBody(required = false) RdsoImportRequest request, HttpSession s) {
		var user = auth.requireItAdmin(s);
		if (request == null)
			request = new RdsoImportRequest(null);
		audit.record(user.getUserId(), "catalog_import", "catalog", request.catalogJson(), Map.of());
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
