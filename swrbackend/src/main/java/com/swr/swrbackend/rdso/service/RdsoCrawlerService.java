package com.swr.swrbackend.rdso.service;

import java.io.InputStream;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.security.MessageDigest;
import java.time.Duration;
import java.time.Instant;
import java.util.*;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ConcurrentLinkedQueue;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.function.Supplier;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.jsoup.Jsoup;
import org.jsoup.nodes.Document;
import org.jsoup.nodes.Element;
import org.jsoup.nodes.Node;
import org.jsoup.nodes.TextNode;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.swr.swrbackend.rdso.dto.RdsoImportResult;
import com.swr.swrbackend.rdso.entity.*;
import com.swr.swrbackend.rdso.repository.*;

@Service
public class RdsoCrawlerService {
	private final RdsoCrawlerRunRepository runs;
	private final RdsoCategoryRepository categories;
	private final RdsoSubheadRepository subheads;
	private final RdsoDrawingRepository drawings;
	private final RdsoFileRepository files;
	private final Path storageRoot;
	private final String entryUrl;
	private final String allowedHost;
	private final int maxRetries;
	private final int maxBytes;
	private final int readTimeoutSeconds;
	private final int fileTimeoutSeconds;
	private final int fileWorkers;
	private final boolean skipPostback;
	private final boolean downloadFiles;
	private final HttpClient http;
	private static final String USER_AGENT = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) SwrPmisRdsoCrawler/1.0";
	private final AtomicBoolean active = new AtomicBoolean(false);
	private final ObjectMapper objectMapper;
	private final JdbcTemplate jdbc;

	public RdsoCrawlerService(RdsoCrawlerRunRepository runs, RdsoCategoryRepository categories,
			RdsoSubheadRepository subheads, RdsoDrawingRepository drawings, RdsoFileRepository files,
			@Value("${rdso.crawler.storage-root:${file.upload-dir}/rdso}") String storageRoot,
			@Value("${rdso.crawler.entry-url:}") String entryUrl,
			@Value("${rdso.crawler.allowed-host:}") String allowedHost,
			@Value("${rdso.crawler.max-retries:3}") int maxRetries,
			@Value("${rdso.crawler.connect-timeout-seconds:30}") int connectTimeout,
			@Value("${rdso.crawler.read-timeout-seconds:120}") int readTimeoutSeconds,
			@Value("${rdso.crawler.file-timeout-seconds:20}") int fileTimeoutSeconds,
			@Value("${rdso.crawler.file-workers:6}") int fileWorkers,
			@Value("${rdso.crawler.skip-postback:false}") boolean skipPostback,
			@Value("${rdso.crawler.download-files:true}") boolean downloadFiles,
			@Value("${rdso.crawler.max-response-bytes:104857600}") int maxBytes, ObjectMapper objectMapper,
			JdbcTemplate jdbc) {
		this.jdbc = jdbc;
		this.runs = runs;
		this.categories = categories;
		this.subheads = subheads;
		this.drawings = drawings;
		this.files = files;
		this.storageRoot = Paths.get(storageRoot).toAbsolutePath().normalize();
		this.entryUrl = entryUrl == null ? "" : entryUrl.trim();
		this.allowedHost = allowedHost == null ? "" : allowedHost.trim();
		this.maxRetries = Math.max(1, maxRetries);
		this.readTimeoutSeconds = Math.max(5, readTimeoutSeconds);
		this.fileTimeoutSeconds = Math.max(5, fileTimeoutSeconds);
		this.fileWorkers = Math.min(16, Math.max(1, fileWorkers));
		this.skipPostback = skipPostback;
		this.downloadFiles = downloadFiles;
		this.maxBytes = Math.max(1024 * 1024, maxBytes);
		this.objectMapper = objectMapper;
		// The RDSO site is ASP.NET WebForms: it hands out an ASP.NET_SessionId
		// cookie on the first GET and expects it back on the __doPostBack POST
		// that streams the PDF. Without a cookie jar every postback download
		// comes back as an HTML error page.
		this.http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(connectTimeout))
				.cookieHandler(new java.net.CookieManager()).followRedirects(HttpClient.Redirect.NORMAL).build();
	}

	@Transactional
	public RdsoImportResult importCatalog(String catalogJson) {
		try {
			Path catalog = catalogJson == null || catalogJson.isBlank() ? storageRoot.resolve("catalog_flat.json")
					: storageRoot.resolve(catalogJson).normalize();
			if (!catalog.startsWith(storageRoot) || !Files.isRegularFile(catalog))
				throw new IllegalArgumentException("Catalog file is not available inside RDSO storage");
			JsonNode root = objectMapper.readTree(Files.readString(catalog));
			JsonNode records = root.isArray() ? root : root.path("documents");
			if (!records.isArray())
				records = root.path("drawings");
			if (!records.isArray())
				throw new IllegalArgumentException("Catalog must contain an array");
			int categoryCount = 0, subheadCount = 0, drawingCount = 0, fileCount = 0;
			for (JsonNode record : records) {
				String categoryName = text(record, "category", "category_name", "categoryName");
				String subheadName = text(record, "subhead", "subhead_name", "subheadName");
				String categorySource = text(record, "category_url", "categoryUrl");
				String subheadSource = text(record, "subhead_url", "subheadUrl");
				String key = text(record, "drawing_id", "drawingId", "drawing_key", "document_id", "documentId");
				String name = text(record, "name", "title", "drawing_name");
				String source = text(record, "source_url", "sourceUrl", "url", "link");
				if (categoryName == null || subheadName == null || key == null || name == null || source == null)
					continue;
				var category = categories.findByName(categoryName).orElseGet(RdsoCategory::new);
				boolean newCategory = category.getId() == null;
				category.setName(categoryName.trim());
				category.setSourceUrl(
						category.getSourceUrl() == null
								? (categorySource == null
										? source + "#category="
												+ URLEncoder.encode(categoryName, StandardCharsets.UTF_8)
										: categorySource)
								: category.getSourceUrl());
				category.setLastCheckedAt(Instant.now());
				category = categories.save(category);
				if (newCategory)
					categoryCount++;
				var subhead = subheads.findByNameAndCategoryId(subheadName, category.getId())
						.orElseGet(RdsoSubhead::new);
				boolean newSubhead = subhead.getId() == null;
				subhead.setCategory(category);
				subhead.setName(subheadName.trim());
				subhead.setSourceUrl(
						subhead.getSourceUrl() == null
								? (subheadSource == null
										? source + "#subhead=" + URLEncoder.encode(subheadName, StandardCharsets.UTF_8)
										: subheadSource)
								: subhead.getSourceUrl());
				subhead.setLastCheckedAt(Instant.now());
				subhead = subheads.save(subhead);
				if (newSubhead)
					subheadCount++;
				var drawing = drawings.findByDrawingKey(key).orElseGet(RdsoDrawing::new);
				drawing.setSubhead(subhead);
				drawing.setDrawingKey(key.trim());
				drawing.setName(name.trim());
				drawing.setDescription(text(record, "description"));
				drawing.setSourceUrl(source);
				drawing.setLastCheckedAt(Instant.now());
				drawings.save(drawing);
				drawingCount++;
			}
			return new RdsoImportResult(categoryCount, subheadCount, drawingCount, fileCount);
		} catch (Exception e) {
			if (e instanceof IllegalArgumentException iae)
				throw iae;
			throw new IllegalStateException("Unable to import RDSO catalog", e);
		}
	}

	private String text(JsonNode node, String... names) {
		for (String name : names) {
			JsonNode value = node.get(name);
			if (value != null && !value.isNull() && !value.asText().isBlank())
				return value.asText();
		}
		return null;
	}

	private static final String PHASE_FILES = "{\"phase\":\"files\"}";

	@Transactional
	public RdsoCrawlerRun queue(String userId, String mode) {
		if (runs.existsByStatusIn(List.of("QUEUED", "RUNNING")) || !active.compareAndSet(false, true))
			throw new IllegalStateException("An RDSO crawler run is already active");
		var run = new RdsoCrawlerRun();
		run.setStatus("QUEUED");
		run.setExecutionMode(mode == null ? "MANUAL" : mode);
		run.setInitiatedBy(userId);
		run.setQueuedAt(Instant.now());
		run = runs.save(run);
		final Long id = run.getId();
		CompletableFuture.runAsync(() -> execute(id));
		return run;
	}

	/**
	 * A crawl runs on an in-memory background thread, so a server restart
	 * kills it and leaves the run stuck at RUNNING. On startup, finish that
	 * bookkeeping: a run that had reached the file-download phase is resumed
	 * (pass 1 is skipped, and pass 2 skips every drawing whose current file
	 * was already fetched during this run); anything earlier is just marked
	 * FAILED so a fresh crawl can be started.
	 */
	@EventListener(ApplicationReadyEvent.class)
	public void recoverInterruptedRuns() {
		syncSchema();
		List<RdsoCrawlerRun> stuck;
		try {
			stuck = runs.findByStatusInOrderByIdDesc(List.of("QUEUED", "RUNNING"));
		} catch (Exception e) {
			return;
		}
		boolean resumedOne = false;
		for (RdsoCrawlerRun run : stuck) {
			boolean canResume = !resumedOne && downloadFiles && PHASE_FILES.equals(run.getMetadata());
			if (canResume && active.compareAndSet(false, true)) {
				resumedOne = true;
				log(run, "Server restarted - resuming the file download pass");
				runs.save(run);
				final Long id = run.getId();
				CompletableFuture.runAsync(() -> execute(id));
			} else {
				run.setStatus("FAILED");
				run.setErrorMessage("Interrupted by a server restart; re-run the crawler");
				run.setFinishedAt(Instant.now());
				runs.save(run);
			}
		}
	}

	/**
	 * The RDSO tables are managed by hand (hibernate.hbm2ddl.auto=none), so a
	 * new entity column shipped by the app is missing until a DBA runs the
	 * ALTER - and every crawler screen then 500s with
	 * "column ... does not exist". These statements are all
	 * {@code ADD COLUMN IF NOT EXISTS} (idempotent, additive, safe to re-run),
	 * so applying them on startup keeps the schema in step with the code
	 * without a migration tool. Add a line here whenever an RDSO entity gains a
	 * column; drop old lines once the column is everywhere.
	 */
	private void syncSchema() {
		String[] ddl = {
				"alter table rdso_crawler_run add column if not exists missing_files integer not null default 0" };
		for (String sql : ddl) {
			try {
				jdbc.execute(sql);
			} catch (Exception e) {
				// A DBA-locked column or a permissions issue - log and carry on;
				// the feature that needs the column will surface the real error.
				System.err.println("RDSO schema sync skipped [" + sql + "]: " + e.getMessage());
			}
		}
	}

	/**
	 * Runs on a background thread (see {@link #queue}). Deliberately NOT
	 * {@code @Transactional}: each {@code repository.save(...)} commits on its
	 * own so the category tree, counters and log tail become visible in the UI
	 * as the crawl progresses, instead of only at the very end.
	 */
	public void execute(Long runId) {
		var run = runs.findById(runId).orElseThrow();
		boolean resume = "RUNNING".equals(run.getStatus()) && PHASE_FILES.equals(run.getMetadata());
		try {
			run.setStatus("RUNNING");
			if (run.getStartedAt() == null)
				run.setStartedAt(Instant.now());
			heartbeat(run);
			log(run, resume ? "Crawler resuming after restart" : "Crawler started");
			if (entryUrl.isBlank())
				throw new IllegalStateException("RDSO_ENTRY_URL/rdso.crawler.entry-url is not configured");
			Files.createDirectories(storageRoot);
			ArrayNode catalog = objectMapper.createArrayNode();
			crawl(run, catalog, resume);
			run.setStatus("SUCCEEDED");
			run.setMetadata(null);
			log(run, "Crawler completed");
		} catch (Exception e) {
			run.setStatus("FAILED");
			run.setMetadata(null);
			run.setErrorMessage(e.getMessage());
			log(run, "ERROR: " + e.getMessage());
		} finally {
			run.setFinishedAt(Instant.now());
			heartbeat(run);
			runs.save(run);
			active.set(false);
		}
	}

	private record DrawingRef(Long drawingId, URI drawingUrl) {
	}

	/**
	 * Two passes:
	 *
	 * <ol>
	 * <li><b>Catalog</b> - walk entry &rarr; categories &rarr; subheads &rarr;
	 * drawings using only HTML pages (no file downloads) and persist every
	 * category / subhead / drawing row. This is fast, so the whole category
	 * tree is visible in the UI within a minute or two.</li>
	 * <li><b>Files</b> - for each discovered drawing, fetch its page and
	 * download the drawing file(s). This is the slow, failure-prone part (the
	 * RDSO file host is flaky) and it runs after the catalog is already saved,
	 * so a storm of file failures can never stop the catalog from appearing.</li>
	 * </ol>
	 */
	private void crawl(RdsoCrawlerRun run, ArrayNode catalog, boolean resume) throws Exception {
		Map<Long, ObjectNode> catalogRows = new java.util.concurrent.ConcurrentHashMap<>();
		Queue<DrawingRef> drawingRefs = new ConcurrentLinkedQueue<>();

		if (resume) {
			for (RdsoDrawing d : drawings.findAll()) {
				URI u = safeUriUnchecked(d.getSourceUrl());
				if (u != null)
					drawingRefs.add(new DrawingRef(d.getId(), u));
			}
			log(run, "Resume: catalog walk skipped, " + drawingRefs.size()
					+ " drawings loaded from DB - already-downloaded ones will be skipped");
			runFilePass(run, drawingRefs, catalogRows);
			return;
		}

		URI entry = safeUri(entryUrl);
		Document home = fetchEntryOrFailFast(run, entry);
		List<LinkRef> categoryLinks = discoverCategoryLinks(run, home, entry);
		log(run, "Entry page " + entry + " -> " + categoryLinks.size() + " category link(s): "
				+ categoryLinks.stream().map(LinkRef::url).map(URI::toString).limit(60)
						.reduce((a, b) -> a + " , " + b).orElse("(none)"));
		if (categoryLinks.isEmpty())
			throw new IllegalStateException("No category links found on the entry page " + entry
					+ " - see the log for the anchor dump, then adjust discoverCategoryLinks()");

		AtomicInteger subCount = new AtomicInteger();
		AtomicInteger drawCount = new AtomicInteger();

		// ---- Pass 1: catalog ----------------------------------------------
		// Categories run sequentially (there are few of them); the subhead
		// pages under each category - the bulk of the HTML fetching - run on a
		// worker pool so the whole tree is built in minutes, not hours.
		ExecutorService pass1Pool = Executors.newFixedThreadPool(fileWorkers);
		try {
			int categoryCount = 0;
			for (LinkRef categoryLink : categoryLinks) {
				if (++categoryCount > 1000)
					break;
				URI categoryUrl = categoryLink.url();
				try {
					Document categoryPage = getHtml(categoryUrl);
					RdsoCategory c = categories.findBySourceUrl(categoryUrl.toString()).orElseGet(RdsoCategory::new);
					c.setName(pageLabel(categoryPage, "lblItem", categoryLink.text(), categoryUrl));
					c.setSourceUrl(categoryUrl.toString());
					c.setLastCheckedAt(Instant.now());
					final RdsoCategory category = categories.save(c);
					run.setTotalCategories(run.getTotalCategories() + 1);
					log(run, "Category " + run.getTotalCategories() + ": " + category.getName());

					List<LinkRef> subLinks = subheadLinks(categoryPage, categoryUrl);
					if (subLinks.isEmpty())
						log(run, "  (no subhead links under " + category.getName() + ")");
					List<Future<?>> fs = new ArrayList<>();
					for (LinkRef subLink : subLinks)
						fs.add(pass1Pool.submit(() -> discoverSubhead(run, category, subLink, catalogRows, drawingRefs,
								subCount, drawCount)));
					for (Future<?> f : fs)
						f.get();
					run.setTotalSubheads(subCount.get());
					run.setTotalDrawings(drawCount.get());
					heartbeat(run);
				} catch (Exception e) {
					log(run, "Category failed " + categoryUrl + ": " + e.getMessage());
				}
			}
		} finally {
			pass1Pool.shutdownNow();
			try {
				pass1Pool.awaitTermination(30, TimeUnit.SECONDS);
			} catch (InterruptedException ignored) {
				Thread.currentThread().interrupt();
			}
		}
		run.setTotalSubheads(subCount.get());
		run.setTotalDrawings(drawCount.get());

		log(run, "Catalog done: " + run.getTotalCategories() + " categories / " + run.getTotalSubheads()
				+ " subheads / " + run.getTotalDrawings() + " drawings.");
		catalog.removeAll();
		catalogRows.values().stream()
				.sorted(Comparator.comparing(r -> r.path("category").asText() + " " + r.path("subhead").asText()
						+ " " + r.path("name").asText()))
				.forEach(catalog::add);
		try {
			writeCatalog(catalog);
		} catch (Exception e) {
			log(run, "Could not write catalog_flat.json yet: " + e.getMessage());
		}

		if (!downloadFiles) {
			log(run, "rdso.crawler.download-files=false - skipping the file download pass");
			return;
		}
		// Mark the run "in the file phase" so a server restart resumes here
		// instead of re-walking the whole catalog.
		run.setMetadata(PHASE_FILES);
		heartbeat(run);
		runFilePass(run, drawingRefs, catalogRows);
	}

	/**
	 * Pass 2 - download the file for every drawing, in parallel. A drawing
	 * whose current file was already fetched during this run is skipped, so a
	 * run resumed after a restart carries on from where it left off. Files the
	 * RDSO server has no copy of (404 / HTML) are counted as "missing", not
	 * "failed".
	 */
	private void runFilePass(RdsoCrawlerRun run, Queue<DrawingRef> drawingRefs, Map<Long, ObjectNode> catalogRows)
			throws Exception {
		final Instant runStart = run.getStartedAt();
		log(run, "Downloading files for " + drawingRefs.size() + " drawings...");

		FileStats stats = new FileStats();
		AtomicInteger processed = new AtomicInteger();
		int total = drawingRefs.size();
		ExecutorService pool = Executors.newFixedThreadPool(fileWorkers);
		try {
			List<Future<?>> futures = new ArrayList<>();
			for (DrawingRef ref : drawingRefs)
				futures.add(pool.submit(() -> {
					try {
						downloadDrawingFiles(run, ref, catalogRows, stats, runStart);
					} catch (Exception e) {
						log(run, "Drawing files failed " + ref.drawingUrl() + ": " + e.getMessage());
					}
					try {
						int n = processed.incrementAndGet();
						if (n % 50 == 0 || n == total) {
							syncStats(run, stats);
							log(run, "Files: " + n + "/" + total + " (" + stats.downloaded.get() + " new, "
									+ stats.changed.get() + " changed, " + stats.skipped.get() + " already, "
									+ stats.missing.get() + " missing on RDSO, " + stats.failed.get() + " failed)");
							heartbeat(run);
						}
					} catch (Exception ignored) {
					}
				}));
			for (Future<?> f : futures)
				f.get();

			// One retry for drawings whose download failed transiently.
			List<Long> retry = new ArrayList<>(stats.retryDrawings);
			stats.retryDrawings.clear();
			if (!retry.isEmpty()) {
				log(run, "Retrying " + retry.size() + " transiently-failed drawing(s)...");
				List<Future<?>> retryFutures = new ArrayList<>();
				for (Long drawingId : retry)
					retryFutures.add(pool.submit(() -> {
						try {
							RdsoDrawing d = drawings.findById(drawingId).orElse(null);
							if (d != null) {
								stats.failed.decrementAndGet();
								downloadDrawingFiles(run, new DrawingRef(d.getId(), safeUri(d.getSourceUrl())),
										catalogRows, stats, runStart);
							}
						} catch (Exception ignored) {
						}
					}));
				for (Future<?> f : retryFutures)
					f.get();
			}
		} finally {
			pool.shutdownNow();
			try {
				pool.awaitTermination(30, TimeUnit.SECONDS);
			} catch (InterruptedException ignored) {
				Thread.currentThread().interrupt();
			}
		}
		syncStats(run, stats);
		log(run, "Files done: " + stats.downloaded.get() + " new, " + stats.changed.get() + " changed, "
				+ stats.skipped.get() + " already had a file, " + stats.missing.get() + " missing on RDSO, "
				+ stats.failed.get() + " failed.");
	}

	/** Thread-safe file counters shared across the pass-2 download workers. */
	private static final class FileStats {
		final AtomicInteger total = new AtomicInteger();
		final AtomicInteger downloaded = new AtomicInteger();
		final AtomicInteger changed = new AtomicInteger();
		final AtomicInteger failed = new AtomicInteger();
		/** RDSO's page references a file but its server has no copy (404 / HTML) - not a crawler failure. */
		final AtomicInteger missing = new AtomicInteger();
		/** Drawing already had a current file fetched during this run - skipped (resume). */
		final AtomicInteger skipped = new AtomicInteger();
		final Queue<Long> retryDrawings = new ConcurrentLinkedQueue<>();
	}

	/** RDSO has no file for this drawing: a real 404/403/410, or the postback rendering HTML. */
	private static boolean isMissingFile(Throwable e) {
		String m = String.valueOf(e.getMessage());
		return m.contains("HTTP 404") || m.contains("HTTP 403") || m.contains("HTTP 410") || m.contains("HTTP 500")
				|| m.contains("HTTP 405") || m.toLowerCase().contains("html") || m.toLowerCase().contains("no pdf");
	}

	private void syncStats(RdsoCrawlerRun run, FileStats stats) {
		synchronized (run) {
			run.setTotalFiles(stats.total.get());
			run.setDownloadedFiles(stats.downloaded.get());
			run.setChangedFiles(stats.changed.get());
			run.setFailedFiles(stats.failed.get());
			run.setMissingFiles(stats.missing.get());
		}
	}

	/** Pass 1 unit of work: one subhead page and all the drawing rows on it. */
	private void discoverSubhead(RdsoCrawlerRun run, RdsoCategory category, LinkRef subLink,
			Map<Long, ObjectNode> catalogRows, Queue<DrawingRef> drawingRefs, AtomicInteger subCount,
			AtomicInteger drawCount) {
		URI subUrl = subLink.url();
		try {
			Document subPage = getHtml(subUrl);
			RdsoSubhead sub = subheads.findBySourceUrl(subUrl.toString()).orElseGet(RdsoSubhead::new);
			sub.setCategory(category);
			sub.setName(pageLabel(subPage, "lblSubHead", subLink.text(), subUrl));
			sub.setSourceUrl(subUrl.toString());
			sub.setLastCheckedAt(Instant.now());
			sub = subheads.save(sub);
			subCount.incrementAndGet();

			for (LinkRef drawingLink : drawingLinks(subPage, subUrl)) {
				URI drawingUrl = drawingLink.url();
				try {
					String key = drawingUrl.toString();
					RdsoDrawing drawing = drawings.findBySourceUrl(key).orElseGet(RdsoDrawing::new);
					String drawingNo = drawingNumber(drawingLink.text(), () -> fileName(drawingUrl));
					String title = drawingLink.trailingText();
					drawing.setSubhead(sub);
					drawing.setDrawingKey(drawingNo);
					drawing.setName(drawingNo);
					if (title != null && !title.isBlank())
						drawing.setDescription(title.trim());
					drawing.setSourceUrl(key);
					drawing.setLastCheckedAt(Instant.now());
					drawing = drawings.save(drawing);
					drawCount.incrementAndGet();

					ObjectNode row = objectMapper.createObjectNode();
					row.put("category", category.getName());
					row.put("subhead", sub.getName());
					row.put("drawing_id", drawing.getDrawingKey());
					row.put("name", drawing.getName());
					row.put("description", drawing.getDescription() == null ? "" : drawing.getDescription());
					row.put("source_url", drawing.getSourceUrl());
					row.putArray("files");
					catalogRows.put(drawing.getId(), row);
					drawingRefs.add(new DrawingRef(drawing.getId(), drawingUrl));
				} catch (Exception e) {
					log(run, "Drawing failed " + drawingUrl + ": " + e.getMessage());
				}
			}
		} catch (Exception e) {
			log(run, "Subhead failed " + subUrl + ": " + e.getMessage());
		}
	}

	private void downloadDrawingFiles(RdsoCrawlerRun run, DrawingRef ref, Map<Long, ObjectNode> catalogRows,
			FileStats stats, Instant runStart) throws Exception {
		RdsoDrawing drawing = drawings.findById(ref.drawingId()).orElse(null);
		if (drawing == null)
			return;
		// Resume / no-rework: if this drawing's current file was already fetched
		// (or re-checked) during this same run, don't touch it again. This is
		// what lets a run that was killed mid-file-pass carry on from where it
		// stopped instead of re-downloading every PDF.
		if (runStart != null) {
			var current = files.findFirstByDrawingIdAndCurrentTrue(drawing.getId()).orElse(null);
			if (current != null && current.getLastCheckedAt() != null
					&& !current.getLastCheckedAt().isBefore(runStart)) {
				stats.skipped.incrementAndGet();
				return;
			}
		}
		Document drawingPage = getHtml(ref.drawingUrl(), Math.max(fileTimeoutSeconds * 2, 20));
		if (drawing.getDescription() == null || drawing.getDescription().isBlank()) {
			String desc = drawingDescription(drawingPage);
			if (desc != null && !desc.isBlank()) {
				drawing.setDescription(desc.trim());
				drawings.save(drawing);
			}
		}
		ObjectNode row = catalogRows.get(drawing.getId());
		ArrayNode fileUrls = row != null && row.get("files") instanceof ArrayNode a ? a : objectMapper.createArrayNode();
		synchronized (fileUrls) {
			// On this RDSO deployment the drawing file is served ONLY through the
			// __doPostBack('...lnkPdfFile') control - the uploadedDrawing/*.pdf
			// path the page also shows is a hopeful link the server 404s. So if
			// a postback control exists, use it exclusively; only fall back to
			// direct file URLs when there is no postback (e.g. image drawings).
			String pdfPostbackTarget = skipPostback ? null : findPdfPostbackTarget(drawingPage);
			if (pdfPostbackTarget != null) {
				processPostbackFile(run, drawing, drawingPage, ref.drawingUrl(), pdfPostbackTarget, fileUrls, stats);
			} else {
				for (URI fileUrl : fileLinks(drawingPage, ref.drawingUrl())) {
					fileUrls.add(fileUrl.toString());
					processFile(run, drawing, fileUrl, stats, true);
				}
			}
		}
	}

	private void writeCatalog(ArrayNode catalog) throws Exception {
		Files.createDirectories(storageRoot);
		Files.writeString(storageRoot.resolve("catalog_flat.json"),
				objectMapper.writerWithDefaultPrettyPrinter().writeValueAsString(catalog), StandardOpenOption.CREATE,
				StandardOpenOption.TRUNCATE_EXISTING);
		var meta = objectMapper.createObjectNode();
		meta.put("generatedAt", Instant.now().toString());
		meta.put("count", catalog.size());
		Files.writeString(storageRoot.resolve("__meta__.json"), meta.toString(), StandardOpenOption.CREATE,
				StandardOpenOption.TRUNCATE_EXISTING);
	}

	/**
	 * Downloads one static drawing file. No HEAD probe (the RDSO host rejects
	 * HEAD for most files) - a single GET, made conditional with
	 * If-None-Match / If-Modified-Since when we already hold a current copy so
	 * an unchanged file costs one cheap 304. Transient failures (timeout,
	 * 429, 5xx) are queued for one retry when {@code queueRetry} is true.
	 */
	private void processFile(RdsoCrawlerRun run, RdsoDrawing drawing, URI uri, FileStats stats, boolean queueRetry) {
		stats.total.incrementAndGet();
		Path temp = null;
		try {
			var current = files.findFirstByDrawingIdAndCurrentTrue(drawing.getId()).orElse(null);
			HttpResponse<InputStream> response = fileGet(uri, current);
			if (response.statusCode() == 304) {
				if (current != null) {
					current.setLastCheckedAt(Instant.now());
					files.save(current);
				}
				return;
			}
			String etag = response.headers().firstValue("ETag").orElse(null);
			String modified = response.headers().firstValue("Last-Modified").orElse(null);
			long length = response.headers().firstValueAsLong("Content-Length").orElse(-1L);
			temp = Files.createTempFile(storageRoot, "rdso-", ".tmp");
			long size = 0;
			MessageDigest digest = MessageDigest.getInstance("SHA-256");
			try (InputStream in = response.body(); var out = Files.newOutputStream(temp)) {
				byte[] buf = new byte[65536];
				int n;
				while ((n = in.read(buf)) >= 0) {
					size += n;
					if (size > maxBytes)
						throw new IllegalStateException("File exceeds maximum size");
					digest.update(buf, 0, n);
					out.write(buf, 0, n);
				}
			}
			String sha = hex(digest.digest());
			if (current != null && sha.equals(current.getSha256())) {
				Files.deleteIfExists(temp);
				current.setEtag(etag);
				current.setLastModified(modified);
				current.setLastCheckedAt(Instant.now());
				files.save(current);
				return;
			}
			String safe = sanitize(fileName(uri));
			Path relative = Paths.get("drawings", String.valueOf(drawing.getId()), sha + "-" + safe);
			Path target = storageRoot.resolve(relative).normalize();
			if (!target.startsWith(storageRoot))
				throw new IllegalStateException("Invalid storage path");
			Files.createDirectories(target.getParent());
			Files.move(temp, target, StandardCopyOption.ATOMIC_MOVE, StandardCopyOption.REPLACE_EXISTING);
			if (current != null) {
				current.setCurrent(false);
				current.setArchived(true);
				files.save(current);
			}
			var row = new RdsoFile();
			row.setDrawing(drawing);
			row.setSourceUrl(uri.toString());
			row.setOriginalFileName(safe);
			row.setStoredRelativePath(relative.toString().replace('\\', '/'));
			row.setContentType(response.headers().firstValue("Content-Type").orElse("application/octet-stream"));
			row.setFileSize(size);
			row.setContentLength(length < 0 ? size : length);
			row.setSha256(sha);
			row.setEtag(etag);
			row.setLastModified(modified);
			row.setCurrent(true);
			row.setArchived(false);
			row.setDownloadedAt(Instant.now());
			row.setLastCheckedAt(Instant.now());
			files.save(row);
			if (current == null)
				stats.downloaded.incrementAndGet();
			else
				stats.changed.incrementAndGet();
		} catch (Exception e) {
			if (temp != null) {
				try {
					Files.deleteIfExists(temp);
				} catch (Exception ignored) {
				}
			}
			if (isMissingFile(e)) {
				stats.missing.incrementAndGet();
			} else if (queueRetry && isTransient(e)) {
				stats.failed.incrementAndGet();
				stats.retryDrawings.add(drawing.getId());
			} else {
				stats.failed.incrementAndGet();
				log(run, "File failed " + uri + ": " + e.getMessage());
			}
		}
	}

	/** Single GET for a file, conditional when we hold a current copy. */
	private HttpResponse<InputStream> fileGet(URI uri, RdsoFile current) throws Exception {
		Exception last = null;
		for (int attempt = 1; attempt <= Math.min(2, maxRetries); attempt++) {
			var b = HttpRequest.newBuilder(uri).timeout(Duration.ofSeconds(fileTimeoutSeconds))
					.header("User-Agent", USER_AGENT).GET();
			if (current != null && current.getEtag() != null)
				b.header("If-None-Match", current.getEtag());
			if (current != null && current.getLastModified() != null)
				b.header("If-Modified-Since", current.getLastModified());
			try {
				HttpResponse<InputStream> r = http.send(b.build(), HttpResponse.BodyHandlers.ofInputStream());
				int s = r.statusCode();
				if (s == 304 || (s >= 200 && s < 300))
					return r;
				r.body().close();
				if (s != 429 && s != 500 && s != 502 && s != 503 && s != 504)
					throw new IllegalStateException("HTTP " + s);
				last = new IllegalStateException("HTTP " + s);
			} catch (java.io.IOException ioe) {
				last = ioe;
			}
			Thread.sleep(Math.min(4000L, 400L * attempt));
		}
		throw last != null ? last : new IllegalStateException("request failed");
	}

	private boolean isTransient(Throwable e) {
		String m = String.valueOf(e.getMessage()).toLowerCase();
		return e instanceof java.io.IOException || m.contains("timed out") || m.contains("timeout")
				|| m.contains("http 429") || m.contains("http 500") || m.contains("http 502")
				|| m.contains("http 503") || m.contains("http 504") || m.contains("connection reset")
				|| m.contains("goaway") || m.contains("eof");
	}

	private static final Pattern POSTBACK_TARGET_PATTERN = Pattern.compile("__doPostBack\\('([^']+)',\\s*''\\)");

	/**
	 * The real download on this site is not a static file URL: the "to the
	 * PDF!" link is an ASP.NET WebForms postback (__doPostBack) that streams
	 * the PDF as the response to a POST back to the same page. Detect that
	 * control so processPostbackFile can replay the postback.
	 */
	private String findPdfPostbackTarget(Document page) {
		for (var a : page.select("a[href^=javascript:__doPostBack]")) {
			Matcher m = POSTBACK_TARGET_PATTERN.matcher(a.attr("href"));
			if (!m.find())
				continue;
			String target = m.group(1);
			String text = a.text() == null ? "" : a.text().toLowerCase();
			if (target.toLowerCase().contains("pdf") || text.contains("pdf"))
				return target;
		}
		return null;
	}

	/**
	 * Replays an ASP.NET WebForms postback (submitting every current form
	 * field plus __EVENTTARGET/__EVENTARGUMENT, exactly as a real postback
	 * would) to download the file the "to the PDF!" control streams back.
	 * There is no static URL for this file, so change detection is done by
	 * comparing the freshly downloaded SHA-256 against the current file's
	 * hash instead of HEAD-based ETag/Last-Modified/Content-Length.
	 */
	private void processPostbackFile(RdsoCrawlerRun run, RdsoDrawing drawing, Document drawingPage, URI drawingUrl,
			String eventTarget, ArrayNode fileUrls, FileStats stats) {
		stats.total.incrementAndGet();
		String pseudoUrl = drawingUrl + "#" + eventTarget;
		fileUrls.add(pseudoUrl);
		Path temp = null;
		try {
			String body = buildPostbackBody(drawingPage, eventTarget);
			// This is the real file download (a multi-MB PDF stream), so give it
			// the full read timeout, not the short fail-fast file timeout.
			HttpRequest request = HttpRequest.newBuilder(drawingUrl).timeout(Duration.ofSeconds(readTimeoutSeconds))
					.header("Content-Type", "application/x-www-form-urlencoded").header("Referer", drawingUrl.toString())
					.header("User-Agent", USER_AGENT).POST(HttpRequest.BodyPublishers.ofString(body)).build();
			HttpResponse<InputStream> response = http.send(request, HttpResponse.BodyHandlers.ofInputStream());
			int status = response.statusCode();
			if (status < 200 || status >= 300)
				throw new IllegalStateException("HTTP " + status);
			String contentType = response.headers().firstValue("Content-Type").orElse("");
			if (contentType.toLowerCase().contains("text/html")) {
				// The postback rendered a viewer page instead of streaming the
				// file - pull the real PDF URL out of that HTML and fetch it.
				String html = new String(response.body().readAllBytes(), StandardCharsets.UTF_8);
				URI pdf = extractPdfUrl(html, drawingUrl);
				if (pdf == null)
					throw new IllegalStateException("Postback returned HTML with no PDF link");
				response = fileGet(pdf, null);
				contentType = response.headers().firstValue("Content-Type").orElse("application/pdf");
			}

			temp = Files.createTempFile(storageRoot, "rdso-", ".tmp");
			long size = 0;
			MessageDigest digest = MessageDigest.getInstance("SHA-256");
			try (InputStream in = response.body(); var out = Files.newOutputStream(temp)) {
				byte[] buf = new byte[8192];
				int n;
				while ((n = in.read(buf)) >= 0) {
					size += n;
					if (size > maxBytes)
						throw new IllegalStateException("File exceeds maximum size");
					digest.update(buf, 0, n);
					out.write(buf, 0, n);
				}
			}
			String sha = hex(digest.digest());
			var current = files.findFirstByDrawingIdAndCurrentTrue(drawing.getId()).orElse(null);
			if (current != null && sha.equals(current.getSha256())) {
				Files.deleteIfExists(temp);
				current.setLastCheckedAt(Instant.now());
				files.save(current);
				return;
			}
			String filename = contentDispositionFilename(response)
					.orElseGet(() -> sanitize(drawing.getDrawingKey() + ".pdf"));
			String safe = sanitize(filename);
			Path relative = Paths.get("drawings", String.valueOf(drawing.getId()), sha + "-" + safe);
			Path target = storageRoot.resolve(relative).normalize();
			if (!target.startsWith(storageRoot))
				throw new IllegalStateException("Invalid storage path");
			Files.createDirectories(target.getParent());
			Files.move(temp, target, StandardCopyOption.ATOMIC_MOVE, StandardCopyOption.REPLACE_EXISTING);
			if (current != null) {
				current.setCurrent(false);
				current.setArchived(true);
				files.save(current);
			}
			var row = new RdsoFile();
			row.setDrawing(drawing);
			row.setSourceUrl(pseudoUrl);
			row.setOriginalFileName(safe);
			row.setStoredRelativePath(relative.toString().replace('\\', '/'));
			row.setContentType(contentType.isBlank() ? "application/pdf" : contentType);
			row.setFileSize(size);
			row.setContentLength(size);
			row.setSha256(sha);
			row.setCurrent(true);
			row.setArchived(false);
			row.setDownloadedAt(Instant.now());
			row.setLastCheckedAt(Instant.now());
			files.save(row);
			if (current == null)
				stats.downloaded.incrementAndGet();
			else
				stats.changed.incrementAndGet();
		} catch (Exception e) {
			if (temp != null) {
				try {
					Files.deleteIfExists(temp);
				} catch (Exception ignored) {
				}
			}
			if (isMissingFile(e)) {
				// RDSO simply has no file for this drawing - not a crawler error.
				stats.missing.incrementAndGet();
			} else if (isTransient(e)) {
				stats.failed.incrementAndGet();
				stats.retryDrawings.add(drawing.getId());
			} else {
				stats.failed.incrementAndGet();
				log(run, "Postback file failed " + pseudoUrl + ": " + e.getMessage());
			}
		}
	}

	/**
	 * Finds a real PDF URL inside a viewer/HTML page - an embed / iframe /
	 * object source, an anchor to a .pdf, a hidden hndfilepath field, or a
	 * {@code window.open('...pdf')} call.
	 */
	private URI extractPdfUrl(String html, URI base) {
		Document doc = Jsoup.parse(html, base.toString());
		for (String sel : new String[] { "embed[src]", "iframe[src]", "object[data]", "a[href$=.pdf]",
				"a[href*=.pdf]" }) {
			for (var el : doc.select(sel)) {
				String v = el.hasAttr("src") ? el.absUrl("src")
						: el.hasAttr("data") ? el.absUrl("data") : el.absUrl("href");
				if (v != null && v.toLowerCase().contains(".pdf")) {
					URI u = safeUriUnchecked(v);
					if (u != null && allowed(u))
						return u;
				}
			}
		}
		Matcher m = Pattern.compile("(?i)(?:window\\.open|href|src|value)\\s*[=(]\\s*['\"]([^'\"]+\\.pdf[^'\"]*)['\"]")
				.matcher(html);
		if (m.find()) {
			URI u = safeUriUnchecked(URI.create(base.toString()).resolve(m.group(1)).toString());
			if (u != null && allowed(u))
				return u;
		}
		return null;
	}

	private String buildPostbackBody(Document drawingPage, String eventTarget) {
		Map<String, String> fields = new LinkedHashMap<>();
		for (var input : drawingPage.select("form input[name]")) {
			String type = input.attr("type").isBlank() ? "text" : input.attr("type").toLowerCase();
			if (type.equals("checkbox") || type.equals("radio")) {
				if (input.hasAttr("checked"))
					fields.put(input.attr("name"), input.attr("value"));
				continue;
			}
			if (type.equals("submit") || type.equals("button") || type.equals("image") || type.equals("file"))
				continue;
			fields.put(input.attr("name"), input.attr("value"));
		}
		for (var select : drawingPage.select("form select[name]")) {
			var options = select.select("option");
			var selected = options.select("[selected]").first();
			String value = selected != null ? selected.attr("value") : (!options.isEmpty() ? options.first().attr("value") : "");
			fields.put(select.attr("name"), value);
		}
		for (var textarea : drawingPage.select("form textarea[name]")) {
			fields.put(textarea.attr("name"), textarea.text());
		}
		fields.put("__EVENTTARGET", eventTarget);
		fields.put("__EVENTARGUMENT", "");

		StringBuilder body = new StringBuilder();
		for (var entry : fields.entrySet()) {
			if (body.length() > 0)
				body.append('&');
			body.append(URLEncoder.encode(entry.getKey(), StandardCharsets.UTF_8)).append('=')
					.append(URLEncoder.encode(entry.getValue() == null ? "" : entry.getValue(), StandardCharsets.UTF_8));
		}
		return body.toString();
	}

	private Optional<String> contentDispositionFilename(HttpResponse<?> response) {
		return response.headers().firstValue("Content-Disposition").flatMap(v -> {
			Matcher m = Pattern.compile("filename=\"?([^\";]+)\"?").matcher(v);
			return m.find() ? Optional.of(m.group(1)) : Optional.empty();
		});
	}

	/**
	 * Reachability gate for the very first request of a crawl. A normal page
	 * fetch ({@link #getHtml(URI)}) retries {@code maxRetries} times at
	 * {@code readTimeoutSeconds} each - appropriate for one flaky page mid-walk,
	 * but if the whole RDSO site is down that adds up to several minutes before
	 * the run fails with a generic error. This does one attempt, capped at 20s
	 * regardless of the configured timeouts, and turns any failure into a clear
	 * "site is down" message instead of a raw exception.
	 */
	private Document fetchEntryOrFailFast(RdsoCrawlerRun run, URI entry) throws Exception {
		int probeTimeout = Math.min(20, Math.max(5, readTimeoutSeconds));
		try {
			HttpRequest probe = HttpRequest.newBuilder(entry).timeout(Duration.ofSeconds(probeTimeout))
					.header("User-Agent", USER_AGENT).GET().build();
			HttpResponse<String> response = http.send(probe, HttpResponse.BodyHandlers.ofString());
			int status = response.statusCode();
			if (status < 200 || status >= 300)
				throw new IllegalStateException(
						"RDSO site (" + entry.getHost() + ") responded with HTTP " + status + " for " + entry);
			return Jsoup.parse(response.body(), entry.toString());
		} catch (java.io.IOException | InterruptedException e) {
			log(run, "Entry page unreachable within " + probeTimeout + "s: " + e);
			throw new IllegalStateException("RDSO site (" + entry.getHost()
					+ ") is not responding - it did not answer within " + probeTimeout
					+ "s. The source server is most likely down; try the crawl again later.");
		}
	}

	private <T> HttpResponse<T> request(URI uri, HttpResponse.BodyHandler<T> handler, String method) throws Exception {
		return request(uri, handler, method, readTimeoutSeconds);
	}

	private <T> HttpResponse<T> request(URI uri, HttpResponse.BodyHandler<T> handler, String method, int timeoutSeconds)
			throws Exception {
		for (int attempt = 1; attempt <= maxRetries; attempt++) {
			HttpRequest request = HttpRequest.newBuilder(uri).timeout(Duration.ofSeconds(timeoutSeconds))
					.header("User-Agent", USER_AGENT).method(method, HttpRequest.BodyPublishers.noBody()).build();
			HttpResponse<T> response = http.send(request, handler);
			int status = response.statusCode();
			if (status >= 200 && status < 300)
				return response;
			if (status != 429 && status != 503 && status != 504)
				throw new IllegalStateException("HTTP " + status);
			Thread.sleep(Math.min(10000L, 500L * attempt));
		}
		throw new IllegalStateException("Remote request failed after retries");
	}

	private Document getHtml(URI uri) throws Exception {
		return Jsoup.parse(request(uri, HttpResponse.BodyHandlers.ofString(), "GET").body(), uri.toString());
	}

	/** Like {@link #getHtml(URI)} but with a bounded timeout - used for the
	 * pass-2 drawing pages so a slow RDSO page can't stall a worker for
	 * {@code readTimeoutSeconds}. */
	private Document getHtml(URI uri, int timeoutSeconds) throws Exception {
		return Jsoup.parse(request(uri, HttpResponse.BodyHandlers.ofString(), "GET", timeoutSeconds).body(),
				uri.toString());
	}

	/**
	 * A discovered link. {@code text} is the anchor text; {@code trailingText}
	 * is the plain text that immediately follows the anchor in the markup. On
	 * the RDSO subhead page (frmDrawing.aspx) each drawing is rendered as
	 * {@code <a href="frmDrawingView...">BA-11151</a> General arrangement<br>},
	 * so the drawing number is the anchor text and the human title is the
	 * trailing text.
	 */
	private record LinkRef(URI url, String text, String trailingText) {
	}

	/**
	 * The RDSO entry page (frmLink.aspx) is the least predictable page in the
	 * hierarchy across deployments, so category discovery tries several
	 * strategies in order and logs what each one found. The first strategy
	 * that yields more than one link wins; if only strategy would give exactly
	 * one, the union of all strategies is used so a partial match still beats
	 * nothing.
	 *
	 * If this still returns just one category on the live site, capture the
	 * real frmLink.aspx HTML and add the matching selector here - every other
	 * hop (subhead, drawing, title) was fitted to real HTML the same way.
	 */
	private List<LinkRef> discoverCategoryLinks(RdsoCrawlerRun run, Document page, URI base) {
		List<Map.Entry<String, List<LinkRef>>> strategies = new ArrayList<>();
		strategies.add(Map.entry("div.descrip2 a", selectedLinks(page, base, "div.descrip2 a[href]")));
		strategies.add(Map.entry("div.descrip1 a", selectedLinks(page, base, "div.descrip1 a[href]")));
		strategies.add(Map.entry("a[href*=frmSubHead]", selectedLinks(page, base, "a[href*='frmSubHead']")));
		strategies.add(Map.entry("a[href*=frmDrawing.aspx] (no s=)", selectedLinks(page, base, "a[href*='frmDrawing.aspx']")
				.stream().filter(l -> !l.url().toString().contains("s=")).toList()));
		strategies.add(Map.entry("a href contains frmSubHead/frmCategory/frmDrawing",
				selectedLinks(page, base, "a[href]").stream().filter(l -> {
					String h = l.url().toString().toLowerCase();
					return (h.contains("frmsubhead") || h.contains("frmcategory") || h.contains("frmgroup")
							|| h.contains("frmdrawing.aspx")) && !h.contains("frmdrawingview");
				}).toList()));

		List<LinkRef> best = List.of();
		for (var s : strategies) {
			log(run, "  category strategy [" + s.getKey() + "] -> " + s.getValue().size());
			if (s.getValue().size() > best.size())
				best = s.getValue();
			if (best.size() > 1)
				break;
		}

		int postbacks = page.select("a[href^=javascript:__doPostBack], a[onclick*=__doPostBack]").size();
		if (best.size() <= 1) {
			if (postbacks > 0)
				log(run, "  NOTE: entry page has " + postbacks + " __doPostBack link(s) - the category menu is "
						+ "JavaScript-driven; the crawler needs the real category page URLs to proceed");
			String dump = page.select("a[href]").stream()
					.map(a -> "'" + a.text().trim() + "' -> " + a.absUrl("href")).filter(x -> !x.endsWith("-> "))
					.distinct().limit(60).reduce((a, b) -> a + "\n    " + b).orElse("(no anchors)");
			log(run, "  entry page anchor dump:\n    " + dump);
		}
		return best;
	}

	private List<LinkRef> subheadLinks(Document page, URI base) {
		List<LinkRef> result = selectedLinks(page, base, "div.descrip1 a[href]");
		return !result.isEmpty() ? result : selectedLinks(page, base, "a[href*='frmDrawing.aspx']");
	}

	private List<LinkRef> drawingLinks(Document page, URI base) {
		List<LinkRef> result = selectedLinks(page, base, "a[href*='frmDrawingView.aspx']");
		return !result.isEmpty() ? result
				: selectedLinks(page, base, "a[href]").stream()
						.filter(link -> link.url().toString().toLowerCase().contains("frmdrawingview")).toList();
	}

	/**
	 * The RDSO frmDrawingView.aspx page points at its drawing file in several
	 * redundant places, all resolving to
	 * {@code <base>/drawing/uploadedDrawing/<filename>}:
	 *
	 * <ul>
	 * <li>{@code <object data="uploadedDrawing/10424-R.pdf">} - the canonical
	 * relative URL (PDF drawings);</li>
	 * <li>{@code <input id="ctl00_cntBody_hndfilepath" value="uploadedDrawing/x.jpg">}
	 * - image drawings; the literal string {@code "no"} for PDF drawings;</li>
	 * <li>{@code <input id="ctl00_cntBody_hdnDownldFile" value="D:/.../Drawing/uploadedDrawing/10424-R.pdf">}
	 * (a server-side Windows path, backslashes in the real markup) - only its
	 * file name is useful.</li>
	 * </ul>
	 *
	 * Every source is reduced to a bare file name and one clean URL per file
	 * is produced, so we no longer generate the mangled/duplicate candidates
	 * that inflated the "failed" count.
	 */
	private List<URI> fileLinks(Document page, URI base) {
		Set<String> relatives = new LinkedHashSet<>();
		for (var el : page.select("object[data], embed[src], iframe[src], input[id*=hndfilepath], "
				+ "input[name*=hndfilepath], input[id*=hdnDownldFile], input[name*=hdnDownldFile], a[href]")) {
			String value = el.hasAttr("data") ? el.attr("data")
					: el.hasAttr("src") ? el.attr("src") : el.hasAttr("href") ? el.attr("href") : el.attr("value");
			String rel = uploadedFileRelative(value);
			if (rel != null)
				relatives.add(rel);
		}
		return relatives.stream().map(rel -> {
			try {
				return safeUri(base.resolve(rel).toString());
			} catch (Exception e) {
				return null;
			}
		}).filter(Objects::nonNull).filter(this::allowed).distinct().toList();
	}

	/**
	 * Turns any of the RDSO file references into a clean
	 * {@code uploadedDrawing/<filename>} relative path, or null if the value is
	 * not a drawing file ("no", an icon, no recognised extension).
	 */
	private String uploadedFileRelative(String value) {
		if (value == null)
			return null;
		String v = value.replace('\\', '/').trim();
		if (v.isBlank() || v.equalsIgnoreCase("no"))
			return null;
		int cut = v.indexOf('?');
		if (cut >= 0)
			v = v.substring(0, cut);
		cut = v.indexOf('#');
		if (cut >= 0)
			v = v.substring(0, cut);
		String fileName = v.substring(v.lastIndexOf('/') + 1);
		String lower = fileName.toLowerCase();
		boolean isDoc = lower.endsWith(".pdf") || lower.endsWith(".jpg") || lower.endsWith(".jpeg")
				|| lower.endsWith(".png") || lower.endsWith(".gif") || lower.endsWith(".bmp") || lower.endsWith(".tif")
				|| lower.endsWith(".tiff") || lower.endsWith(".zip") || lower.endsWith(".dwg") || lower.endsWith(".doc")
				|| lower.endsWith(".docx");
		if (!isDoc || lower.equals("download.png") || lower.equals("search3.jpg") || v.contains("/images/"))
			return null;
		return "uploadedDrawing/" + fileName;
	}

	private List<LinkRef> selectedLinks(Document page, URI base, String selector) {
		Map<URI, LinkRef> found = new LinkedHashMap<>();
		for (var a : page.select(selector)) {
			if (!a.hasAttr("href"))
				continue;
			String href = a.absUrl("href");
			if (href.isBlank())
				continue;
			URI u = safeUriUnchecked(href);
			if (u == null || !allowed(u) || u.equals(base))
				continue;
			String text = a.text();
			if (text == null || text.isBlank())
				text = a.attr("title");
			found.putIfAbsent(u, new LinkRef(u, text == null ? "" : text.trim(), trailingText(a)));
		}
		return List.copyOf(found.values());
	}

	/**
	 * The drawing title that the RDSO subhead page prints next to each drawing
	 * number link. The real markup nests the link inside inline wrappers and
	 * puts the title as loose text on the row container:
	 *
	 * <pre>
	 * &lt;div class="descrip1"&gt;&lt;u&gt;&lt;img/&gt;&amp;nbsp;&lt;a href='frmDrawingView.aspx?h=70'&gt;BA-11151&lt;/a&gt;&lt;/u&gt;
	 *    General arrangement&lt;/div&gt;
	 * </pre>
	 *
	 * so the title is the {@code div.descrip1} own-text (the text directly in
	 * that div, excluding the {@code <u>}/{@code <a>}/{@code <img>} children).
	 * A simpler layout ({@code <a>BA-11151</a> General arrangement<br>}) is
	 * handled by reading the text node(s) right after the anchor.
	 */
	private String trailingText(Element anchor) {
		for (Element ancestor : anchor.parents()) {
			if (ancestor.hasClass("descrip1")) {
				String own = ancestor.ownText().trim();
				if (!own.isBlank())
					return own;
				break;
			}
		}
		StringBuilder sb = new StringBuilder();
		for (Node node = anchor.nextSibling(); node != null; node = node.nextSibling()) {
			if (node instanceof TextNode textNode)
				sb.append(textNode.text());
			else
				break;
		}
		return sb.toString().trim();
	}

	private List<URI> links(Document page, URI base, boolean filesOnly) {
		return page.select("a[href]").stream().map(a -> a.absUrl("href")).filter(s -> !s.isBlank())
				.map(this::safeUriUnchecked).filter(Objects::nonNull).filter(this::allowed).filter(u -> !u.equals(base))
				.filter(u -> filesOnly ? isFile(u) : !isFile(u)).distinct().toList();
	}

	private boolean isFile(URI u) {
		String p = u.getPath().toLowerCase();
		return p.endsWith(".pdf") || p.endsWith(".zip") || p.endsWith(".dwg") || p.endsWith(".doc")
				|| p.endsWith(".docx") || p.endsWith(".jpg") || p.endsWith(".jpeg") || p.endsWith(".png")
				|| p.endsWith(".gif") || p.endsWith(".bmp") || p.endsWith(".tif") || p.endsWith(".tiff");
	}

	private boolean allowed(URI u) {
		return allowedHost.isBlank() || allowedHost.equalsIgnoreCase(u.getHost());
	}

	private URI safeUri(String value) {
		URI u = URI.create(value);
		if (!allowed(u))
			throw new IllegalArgumentException("URL host is not allowed");
		return u;
	}

	private URI safeUriUnchecked(String value) {
		try {
			return safeUri(value);
		} catch (Exception e) {
			return null;
		}
	}

	/**
	 * Extracts the clean drawing number from link text such as
	 * "BA-11341 (General arrangement)" -> "BA-11341". The parenthetical
	 * description is intentionally dropped, not shown anywhere in the UI.
	 * Text with no parenthetical (e.g. "RDSO/B-1523") is used as-is.
	 */
	private String drawingNumber(String linkText, Supplier<String> fallback) {
		if (linkText == null || linkText.isBlank())
			return fallback.get();
		int paren = linkText.indexOf('(');
		String candidate = (paren > 0 ? linkText.substring(0, paren) : linkText).trim();
		return candidate.isBlank() ? linkText.trim() : candidate;
	}

	/**
	 * The RDSO drawing page carries a human-readable title/description in an
	 * ASP.NET label whose id ends in "lblDrawingDesc" (e.g.
	 * ctl00_cntBody_lblDrawingDesc). The drawing number itself is kept as
	 * drawingKey/name; this text is shown as the "Title" in the library. If the
	 * page has no such label the drawing simply has no description.
	 */
	private String drawingDescription(Document page) {
		for (var span : page.select("span[id*=lblDrawingDesc], [id*=lblDrawingDesc]")) {
			String text = span.text();
			if (text != null && !text.isBlank())
				return text.trim();
		}
		return null;
	}

	/**
	 * Best available name for a category / subhead page. The RDSO pages carry
	 * the authoritative name in a breadcrumb label span whose id contains
	 * "lblItem" (category) or "lblSubHead" (subhead), e.g.
	 * {@code <span id="ctl00_ContentPlaceHolder1_lblSubHead">76.2m BGML loading riveted</span>}.
	 * That is preferred over the (sometimes truncated) text of the link we
	 * followed; the page &lt;title&gt; on this site is a useless constant
	 * (":: Research Design and Standards Organisation ::") so it is only a
	 * last resort before the URL path.
	 */
	private String pageLabel(Document page, String spanIdFragment, String linkText, URI uri) {
		for (Element span : page.select("span[id*=" + spanIdFragment + "]")) {
			String text = span.text();
			if (text != null && !text.isBlank())
				return text.trim();
		}
		if (linkText != null && !linkText.isBlank())
			return linkText.trim();
		String title = page.title();
		return title == null || title.isBlank() ? uri.getPath() : title.trim();
	}

	private String fileName(URI u) {
		String p = u.getPath();
		return p.substring(Math.max(0, p.lastIndexOf('/') + 1));
	}

	private String sanitize(String value) {
		String x = value == null || value.isBlank() ? "document.bin" : value.replaceAll("[^A-Za-z0-9._-]", "_");
		return x.length() > 200 ? x.substring(x.length() - 200) : x;
	}

	private String hex(byte[] bytes) {
		var sb = new StringBuilder();
		for (byte b : bytes)
			sb.append(String.format("%02x", b));
		return sb.toString();
	}

	private void heartbeat(RdsoCrawlerRun run) {
		synchronized (run) {
			run.setLastHeartbeat(Instant.now());
			runs.save(run);
		}
	}

	// Called from parallel pass-2 workers, so guard the shared logTail string.
	private void log(RdsoCrawlerRun run, String line) {
		synchronized (run) {
			String old = run.getLogTail();
			String next = (old == null ? "" : old + "\n") + Instant.now() + " " + line;
			run.setLogTail(next.length() > 20000 ? next.substring(next.length() - 20000) : next);
		}
	}

	public List<RdsoCrawlerRun> recentRuns() {
		return runs.findTop50ByOrderByQueuedAtDesc();
	}

	public RdsoCrawlerRun get(Long id) {
		return runs.findById(id).orElseThrow();
	}
}
