package com.swr.swrbackend.rdso.service;

import java.io.InputStream;
import java.net.CookieManager;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.security.MessageDigest;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ConcurrentLinkedQueue;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.TimeoutException;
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
import jakarta.annotation.PreDestroy;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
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
	private final int postbackTimeoutSeconds;
	private final int taskTimeoutSeconds;
	private final int catalogTaskTimeoutSeconds;
	private final int fileWorkers;
	private final int maxRetryRounds;
	// Pass 2 only: consecutive connection failures before the crawler treats
	// RDSO as down and pauses instead of burning through the rest of the
	// queue. See awaitOutageClear().
	private final int outageDetectCount;
	private final long outagePauseMillis;
	private final boolean skipPostback;
	private final boolean downloadFiles;
	private final HttpClient http;
	private static final String USER_AGENT = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) SwrPmisRdsoCrawler/1.0";
	private final AtomicBoolean active = new AtomicBoolean(false);
	private final ObjectMapper objectMapper;
	/** id of the run currently held by {@link #active}, or null - lets an admin cancel it by id. */
	private volatile Long activeRunId;
	private final AtomicBoolean cancelRequested = new AtomicBoolean(false);
	// Owned by this bean (not a shared/JVM-wide pool) so shutdown() can
	// interrupt anything still running on it whenever this context goes away -
	// otherwise a restart can leave an old execute() call running orphaned,
	// racing a newly resumed run's saves to the same row.
	private final ExecutorService crawlExecutor = Executors.newCachedThreadPool();

	/** Thrown internally to unwind a crawl once {@link #cancel(Long)} has been called. */
	private static final class CrawlCancelledException extends RuntimeException {
		CrawlCancelledException() {
			super("Cancelled by admin");
		}
	}

	public RdsoCrawlerService(RdsoCrawlerRunRepository runs, RdsoCategoryRepository categories,
			RdsoSubheadRepository subheads, RdsoDrawingRepository drawings, RdsoFileRepository files,
			@Value("${rdso.crawler.storage-root:${file.upload-dir}/rdso}") String storageRoot,
			@Value("${rdso.crawler.entry-url:}") String entryUrl,
			@Value("${rdso.crawler.allowed-host:}") String allowedHost,
			@Value("${rdso.crawler.max-retries:3}") int maxRetries,
			@Value("${rdso.crawler.connect-timeout-seconds:30}") int connectTimeout,
			@Value("${rdso.crawler.read-timeout-seconds:120}") int readTimeoutSeconds,
			@Value("${rdso.crawler.file-timeout-seconds:20}") int fileTimeoutSeconds,
			@Value("${rdso.crawler.postback-timeout-seconds:45}") int postbackTimeoutSeconds,
			@Value("${rdso.crawler.task-timeout-seconds:180}") int taskTimeoutSeconds,
			@Value("${rdso.crawler.catalog-task-timeout-seconds:450}") int catalogTaskTimeoutSeconds,
			@Value("${rdso.crawler.file-workers:6}") int fileWorkers,
			@Value("${rdso.crawler.max-retry-rounds:5}") int maxRetryRounds,
			@Value("${rdso.crawler.outage-detect-count:10}") int outageDetectCount,
			@Value("${rdso.crawler.outage-pause-minutes:30}") int outagePauseMinutes,
			@Value("${rdso.crawler.skip-postback:false}") boolean skipPostback,
			@Value("${rdso.crawler.download-files:true}") boolean downloadFiles,
			@Value("${rdso.crawler.max-response-bytes:104857600}") int maxBytes, ObjectMapper objectMapper) {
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
		// Own, shorter timeout than readTimeoutSeconds - the postback POST
		// shouldn't hold a worker for minutes.
		this.postbackTimeoutSeconds = Math.max(10, postbackTimeoutSeconds);
		// Bounds every Future.get() in pass 2, on top of each HTTP call's own
		// timeout - a task that never completes for any reason would otherwise
		// block its Future.get() forever and stall the whole pass. Own knob,
		// not shared with catalogTaskTimeoutSeconds, since pass 2's downloads
		// legitimately need far longer than a pass-1 HTML page ever should.
		this.taskTimeoutSeconds = Math.max(30, taskTimeoutSeconds);
		// Same purpose as taskTimeoutSeconds, for pass 1's subhead discovery -
		// needs margin above request()'s own retry budget there (max-retries x
		// read-timeout-seconds), not pass 2's bandwidth-driven one.
		this.catalogTaskTimeoutSeconds = Math.max(30, catalogTaskTimeoutSeconds);
		this.fileWorkers = Math.min(32, Math.max(1, fileWorkers));
		// Bounded, not literal "until empty" - a drawing genuinely broken on
		// RDSO's end would otherwise loop forever. Whatever's still failing
		// after this many rounds is recorded as a real failure instead.
		this.maxRetryRounds = Math.max(1, maxRetryRounds);
		this.outageDetectCount = Math.max(2, outageDetectCount);
		this.outagePauseMillis = Math.max(1, outagePauseMinutes) * 60_000L;
		this.skipPostback = skipPostback;
		this.downloadFiles = downloadFiles;
		this.maxBytes = Math.max(1024 * 1024, maxBytes);
		this.objectMapper = objectMapper;
		// The RDSO site is ASP.NET WebForms: it hands out an ASP.NET_SessionId
		// cookie on the first GET and expects it back on the __doPostBack POST
		// that streams the PDF. Without a cookie jar every postback download
		// comes back as an HTML error page.
		this.http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(connectTimeout))
				.cookieHandler(new CookieManager()).followRedirects(HttpClient.Redirect.NORMAL).build();
	}

	/** Interrupts any in-flight crawl when this bean is destroyed - see {@link #crawlExecutor}. */
	@PreDestroy
	public void shutdown() {
		crawlExecutor.shutdownNow();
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

	// log_tail is a plain `text` column (no DB-side limit); this is just an
	// application-side cap so one run can't grow it unbounded. The durable
	// per-run CSV (getFailedFilesCsv) is the authoritative failed-file record
	// regardless of this cap.
	private static final int MAX_LOG_TAIL_CHARS = 500_000;

	// Instant.toString() always renders UTC ("...Z") regardless of the JVM's
	// default timezone - format log/CSV timestamps in IST explicitly instead,
	// since this crawler and its operators are India-based.
	private static final ZoneId IST_ZONE = ZoneId.of("Asia/Kolkata");
	private static final DateTimeFormatter IST_FORMAT = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss.SSS")
			.withZone(IST_ZONE);

	private static String istNow() {
		return IST_FORMAT.format(Instant.now()) + " IST";
	}

	/**
	 * Parses {@code run.metadata} as a JSON object, or an empty one if it's
	 * null/blank/not an object. All reads/writes of metadata go through this -
	 * never compare the raw string directly: the column is {@code jsonb}, and
	 * PostgreSQL re-serializes it on every write, so a row freshly reloaded
	 * from the DB never string-equals a hand-written literal.
	 */
	private ObjectNode readMetadata(RdsoCrawlerRun run) {
		String metadata = run.getMetadata();
		if (metadata == null || metadata.isBlank())
			return objectMapper.createObjectNode();
		try {
			JsonNode node = objectMapper.readTree(metadata);
			return node instanceof ObjectNode on ? on : objectMapper.createObjectNode();
		} catch (Exception e) {
			return objectMapper.createObjectNode();
		}
	}

	private boolean isFilePhase(RdsoCrawlerRun run) {
		return "files".equals(readMetadata(run).path("phase").asText(null));
	}

	private int resumeCount(RdsoCrawlerRun run) {
		return readMetadata(run).path("resumeCount").asInt(0);
	}

	/** Marks the run as having reached the file-download phase, preserving any other metadata already set. */
	private void markFilePhase(RdsoCrawlerRun run) {
		ObjectNode node = readMetadata(run);
		node.put("phase", "files");
		run.setMetadata(node.toString());
		run.setPhase("FILES");
	}

	private void incrementResumeCount(RdsoCrawlerRun run) {
		ObjectNode node = readMetadata(run);
		node.put("phase", "files");
		node.put("resumeCount", node.path("resumeCount").asInt(0) + 1);
		run.setMetadata(node.toString());
	}

	/**
	 * True once the main download wave has fully finished and this run has moved
	 * on to retry rounds - lets a restart skip straight back into retrying
	 * ({@code rdso_drawing.retry_pending} rows) instead of re-walking (and
	 * fast-skipping) all 3000+ drawings first. Distinct from {@link #isFilePhase},
	 * which stays true for the rest of the run once set and only tells a restart
	 * "resumable", not which of the two sub-phases to resume into.
	 */
	private boolean isRetryPhaseStarted(RdsoCrawlerRun run) {
		return readMetadata(run).path("retryPhaseStarted").asBoolean(false);
	}

	private void markRetryPhaseStarted(RdsoCrawlerRun run) {
		ObjectNode node = readMetadata(run);
		node.put("retryPhaseStarted", true);
		run.setMetadata(node.toString());
		runs.save(run);
	}

	/** How many retry rounds this run has already completed - 0 if retrying hasn't started yet. */
	private int retryRoundCount(RdsoCrawlerRun run) {
		return readMetadata(run).path("retryRound").asInt(0);
	}

	private void persistRetryRound(RdsoCrawlerRun run, int round) {
		ObjectNode node = readMetadata(run);
		node.put("retryPhaseStarted", true);
		node.put("retryRound", round);
		run.setMetadata(node.toString());
		runs.save(run);
	}

	/**
	 * Re-reads cancellation from the run's own DB row rather than trusting
	 * only the in-memory {@link #cancelRequested} flag: a cancel request can
	 * land on a different backend instance than the one actually executing
	 * the crawl whenever more than one process points at the same database
	 * (each has its own JVM-local {@code activeRunId}/{@code cancelRequested}),
	 * and only a DB-visible flag is guaranteed to reach the right one.
	 */
	private boolean isCancelRequestedInDb(RdsoCrawlerRun run) {
		try {
			return runs.findById(run.getId()).map(r -> readMetadata(r).path("cancelRequested").asBoolean(false))
					.orElse(false);
		} catch (Exception e) {
			return false;
		}
	}

	/**
	 * Deliberately NOT {@code @Transactional}: {@code runs.save(run)} commits on
	 * its own, and the async {@link #execute} task below must never start before
	 * that commit is visible - if it did, {@code execute}'s {@code findById} would
	 * miss the row, blow up on an unwatched pool thread and leave {@link #active}
	 * stuck true (wedging the crawler until the next restart). The {@link #active}
	 * CAS is the real "one run at a time" guard.
	 */
	public RdsoCrawlerRun queue(String userId, String mode) {
		if (runs.existsByStatusIn(List.of("QUEUED", "RUNNING")))
			throw new IllegalStateException("An RDSO crawler run is already active");
		// A terminal FAILED status is always final - a manual or scheduled
		// start must be allowed immediately, with no retry-window wait.
		if (!active.compareAndSet(false, true))
			throw new IllegalStateException("An RDSO crawler run is already active");
		try {
			var run = new RdsoCrawlerRun();
			run.setStatus("QUEUED");
			run.setExecutionMode(mode == null ? "MANUAL" : mode);
			run.setInitiatedBy(userId);
			run.setQueuedAt(Instant.now());
			// existsByStatusIn above is just a fast pre-check for a clear error
			// message - the real, race-proof guarantee is the ux_rdso_crawler_run_one_active
			// database constraint (see db/rdso_schema.sql), which makes this save fail
			// if another QUEUED/RUNNING row already exists, however two calls got here.
			run = runs.save(run);
			final Long id = run.getId();
			crawlExecutor.submit(() -> execute(id));
			return run;
		} catch (org.springframework.dao.DataIntegrityViolationException conflict) {
			active.set(false);
			throw new IllegalStateException("An RDSO crawler run is already active");
		} catch (RuntimeException e) {
			// The row never got saved / scheduled - don't hold the lock.
			active.set(false);
			throw e;
		}
	}

	/**
	 * A crawl runs on an in-memory background thread, so a server restart kills it
	 * and leaves the run stuck at RUNNING. On startup, finish that bookkeeping: a
	 * run that had reached the file-download phase is resumed (pass 1 is skipped,
	 * and pass 2 skips every drawing whose current file was already fetched during
	 * this run); anything earlier is just marked FAILED so a fresh crawl can be
	 * started.
	 *
	 * <p>Deliberately no cap on how many times a run can be resumed: the goal is
	 * for the run to reach SUCCEEDED no matter how many restarts it takes to get
	 * there - individual files that keep failing are tracked (and retried once)
	 * separately in {@code failed_files} without ever failing the whole run.
	 * {@code resumeCount} is still tracked in metadata purely for visibility in
	 * the log (see the "resume #N" line below), not to give up.
	 */
	private static final Logger log = LoggerFactory.getLogger(RdsoCrawlerService.class);

	@EventListener(ApplicationReadyEvent.class)
	public void recoverInterruptedRuns() {
		List<RdsoCrawlerRun> stuck;
		try {
			stuck = runs.findByStatusInOrderByIdDesc(List.of("QUEUED", "RUNNING"));
		} catch (Exception e) {
			// Log loudly: a silent failure here leaves any run stuck at
			// QUEUED/RUNNING forever, blocking every future queue() call with
			// "already active" and no clue why.
			log.error("recoverInterruptedRuns: could not read crawler runs - any run stuck at QUEUED/RUNNING "
					+ "will stay stuck until it's fixed manually. Cause: {}", e.toString());
			return;
		}
		boolean resumedOne = false;
		for (RdsoCrawlerRun run : stuck) {
			// A run cancelled but killed by the restart before it unwound must
			// never be resumed - that would silently undo the cancel.
			if (isCancelRequestedInDb(run)) {
				run.setStatus("CANCELLED");
				run.setPhase(null);
				run.setErrorMessage("Cancelled by user");
				run.setFinishedAt(Instant.now());
				runs.save(run);
				continue;
			}
			int attempts = resumeCount(run);
			boolean canResume = !resumedOne && downloadFiles && isFilePhase(run);
			if (canResume && active.compareAndSet(false, true)) {
				resumedOne = true;
				incrementResumeCount(run);
				log(run, "Server restarted - resuming the file download pass (resume #" + (attempts + 1) + ")");
				runs.save(run);
				final Long id = run.getId();
				crawlExecutor.submit(() -> execute(id));
			} else {
				log(run, "Crawler marked FAILED - interrupted by a server restart and not resumed");
				run.setStatus("FAILED");
				run.setPhase(null);
				run.setErrorMessage("Interrupted by a server restart; re-run the crawler");
				run.setFinishedAt(Instant.now());
				runs.save(run);
			}
		}
	}

	/**
	 * Runs on a background thread (see {@link #queue}). Deliberately NOT
	 * {@code @Transactional}: each {@code repository.save(...)} commits on its own
	 * so the category tree, counters and log tail become visible in the UI as the
	 * crawl progresses, instead of only at the very end.
	 */
	public void execute(Long runId) {
		var found = runs.findById(runId);
		if (found.isEmpty()) {
			// The run row is gone (deleted, or a commit race). Never leave the
			// single-run lock held for a crawl that will never happen.
			active.set(false);
			return;
		}
		var run = found.get();
		boolean resume = "RUNNING".equals(run.getStatus()) && isFilePhase(run);
		activeRunId = runId;
		cancelRequested.set(false);
		try {
			run.setStatus("RUNNING");
			// A resumed run skips pass 1 entirely (it's already past it, or it
			// wouldn't have been resumable) and goes straight into file
			// downloads - reflect that immediately instead of showing "crawling
			// catalog" for a phase this run isn't going to run again.
			run.setPhase(resume ? "FILES" : "CATALOG");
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
			run.setPhase(null);
			log(run, "Crawler completed");
		} catch (CrawlCancelledException e) {
			run.setStatus("CANCELLED");
			run.setMetadata(null);
			run.setPhase(null);
			run.setErrorMessage("Cancelled by admin");
			log(run, "Crawler cancelled by admin");
		} catch (Exception e) {
			run.setStatus("FAILED");
			run.setMetadata(null);
			run.setPhase(null);
			run.setErrorMessage(e.getMessage());
			log(run, "ERROR: " + e.getMessage());
		} finally {
			run.setFinishedAt(Instant.now());
			if (run.getStartedAt() != null)
				log(run, "Total run time: " + formatDuration(
						run.getFinishedAt().toEpochMilli() - run.getStartedAt().toEpochMilli())
						+ " (from first start, including any restarts/resumes in between)");
			heartbeat(run);
			runs.save(run);
			activeRunId = null;
			cancelRequested.set(false);
			active.set(false);
		}
	}

	/**
	 * Requests cancellation of run {@code runId}. The crawl checks this at its
	 * main loop boundaries and unwinds cleanly to CANCELLED, not FAILED - an
	 * in-flight file download is not aborted mid-request, it finishes (or
	 * times out) first. Sets the fast in-memory flag when this instance is the
	 * one executing it, and always also writes the request into the run's own
	 * DB row so it reaches whichever instance actually is - see
	 * {@link #isCancelRequestedInDb}. Returns false only if the run isn't
	 * RUNNING in the database at all.
	 */
	public boolean cancel(Long runId) {
		if (runId == null)
			return false;
		if (runId.equals(activeRunId))
			cancelRequested.set(true);
		return runs.findById(runId).filter(r -> "RUNNING".equals(r.getStatus())).map(r -> {
			ObjectNode node = readMetadata(r);
			node.put("cancelRequested", true);
			r.setMetadata(node.toString());
			runs.save(r);
			return true;
		}).orElse(false);
	}

	private void checkCancelled(RdsoCrawlerRun run) {
		if (cancelRequested.get() || isCancelRequestedInDb(run)) {
			log(run, "Cancellation requested - stopping");
			throw new CrawlCancelledException();
		}
	}

	private record DrawingRef(Long drawingId, URI drawingUrl) {
	}

	/**
	 * Two passes:
	 *
	 * <ol>
	 * <li><b>Catalog</b> - walk entry &rarr; categories &rarr; subheads &rarr;
	 * drawings using only HTML pages (no file downloads) and persist every category
	 * / subhead / drawing row. This is fast, so the whole category tree is visible
	 * in the UI within a minute or two.</li>
	 * <li><b>Files</b> - for each discovered drawing, fetch its page and download
	 * the drawing file(s). This is the slow, failure-prone part (the RDSO file host
	 * is flaky) and it runs after the catalog is already saved, so a storm of file
	 * failures can never stop the catalog from appearing.</li>
	 * </ol>
	 */
	private void crawl(RdsoCrawlerRun run, ArrayNode catalog, boolean resume) throws Exception {
		Map<Long, ObjectNode> catalogRows = new ConcurrentHashMap<>();
		// Keyed by drawing id, not a plain list: RDSO cross-lists some drawings
		// under more than one subhead, and discoverSubhead runs in parallel
		// across subheads with no dedup of its own - a Map makes a second
		// discovery of the same drawing id a no-op instead of two concurrent
		// pass-2 tasks racing to insert the same file row.
		Map<Long, DrawingRef> drawingRefs = new ConcurrentHashMap<>();

		if (resume) {
			for (RdsoDrawing d : drawings.findAll()) {
				URI u = safeUriUnchecked(d.getSourceUrl());
				if (u != null)
					drawingRefs.putIfAbsent(d.getId(), new DrawingRef(d.getId(), u));
			}
			log(run, "Resume: catalog walk skipped, " + drawingRefs.size()
					+ " drawings loaded from DB - already-downloaded ones will be skipped");
			runFilePass(run, drawingRefs, catalogRows);
			return;
		}

		URI entry = safeUri(entryUrl);
		Document home = fetchEntryOrFailFast(run, entry);
		List<LinkRef> categoryLinks = discoverCategoryLinks(run, home, entry);
		log(run, "Entry page " + entry + " -> " + categoryLinks.size() + " category link(s): " + categoryLinks.stream()
				.map(LinkRef::url).map(URI::toString).limit(60).reduce((a, b) -> a + " , " + b).orElse("(none)"));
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
				checkCancelled(run);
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
					awaitAll(run, fs);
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
		catalogRows.values().stream().sorted(Comparator.comparing(
				r -> r.path("category").asText() + " " + r.path("subhead").asText() + " " + r.path("name").asText()))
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
		markFilePhase(run);
		heartbeat(run);
		runFilePass(run, drawingRefs, catalogRows);
	}

	/**
	 * Pass 2 - download the file for every drawing, in parallel. A drawing whose
	 * current file was already fetched during this run is skipped, so a run resumed
	 * after a restart carries on from where it left off. Files the RDSO server has
	 * no copy of (404 / HTML) are counted as "missing", not "failed".
	 */
	private void runFilePass(RdsoCrawlerRun run, Map<Long, DrawingRef> drawingRefs, Map<Long, ObjectNode> catalogRows)
			throws Exception {
		final Instant runStart = run.getStartedAt();
		final long passStart = System.currentTimeMillis();
		log(run, "Downloading files for " + drawingRefs.size() + " drawings...");

		// Seed the counters from whatever this run had already persisted. On a
		// fresh (non-resumed) run every one of these is still 0, so this is a
		// no-op there. On a run resumed after a restart, run's counters already
		// hold everything counted before the interruption - starting a bare
		// `new FileStats()` here would zero them out in memory, and the very
		// first syncStats() call would overwrite the DB with those zeros,
		// making "downloaded/failed" visibly drop mid-run instead of only ever
		// increasing.
		FileStats stats = new FileStats();
		stats.total.set(nz(run.getTotalFiles()));
		stats.downloaded.set(nz(run.getDownloadedFiles()));
		stats.changed.set(nz(run.getChangedFiles()));
		stats.skipped.set(nz(run.getSkippedFiles()));
		stats.failed.set(nz(run.getFailedFiles()));
		stats.missing.set(nz(run.getMissingFiles()));
		AtomicInteger processed = new AtomicInteger();
		int total = drawingRefs.size();
		// Detects RDSO being entirely unreachable (not just slow) and pauses new
		// attempts until it looks back up - see awaitOutageClear()/
		// recordOutageSignal(). Scoped to this one pass/run, not shared across
		// runs.
		OutageGuard outage = new OutageGuard();
		ExecutorService pool = Executors.newFixedThreadPool(fileWorkers);
		try {
			// A restart that lands after the main wave already finished (durably
			// marked by markRetryPhaseStarted() below) must not re-walk and
			// fast-skip all 3000+ drawings again just to reach the retry loop -
			// jump straight there instead.
			if (!isRetryPhaseStarted(run)) {
			List<Future<?>> futures = new ArrayList<>();
			List<String> labels = new ArrayList<>();
			List<Long> ids = new ArrayList<>();
			List<AtomicBoolean> claims = new ArrayList<>();
			for (DrawingRef ref : drawingRefs.values()) {
				labels.add(ref.drawingUrl().toString());
				ids.add(ref.drawingId());
				AtomicBoolean claimed = new AtomicBoolean(false);
				claims.add(claimed);
				futures.add(pool.submit(() -> {
					// Cancel requested while this task was still queued behind others -
					// skip the network work entirely instead of starting it.
					if (cancelRequested.get())
						return;
					// RDSO looks fully down from a recent burst of connection failures -
					// wait here instead of adding this attempt to the pile. Returns once
					// the pause elapses (this task's own attempt then doubles as the
					// "is it back yet" check) or immediately if cancelled.
					if (!awaitOutageClear(run, outage))
						return;
					long taskStart = System.currentTimeMillis();
					// Accumulate into a task-local FileStats, not the shared one - a
					// straggler that finishes after awaitAll already abandoned it (see
					// the claim check below) must not touch the shared counters at all.
					// A lost claim simply discards the local result instead of
					// double-counting a single drawing into two buckets.
					FileStats local = new FileStats();
					try {
						downloadDrawingFiles(run, ref, catalogRows, local, runStart, false, true);
					} catch (Exception e) {
						local.failed.incrementAndGet();
						local.connectIssue = isConnectFailure(e);
						recordFileFailure(run, null, ref.drawingUrl().toString(), e.getMessage());
					}
					long elapsed = System.currentTimeMillis() - taskStart;
					// Future.cancel(true) doesn't reliably interrupt a thread blocked
					// reading an HTTP response, so an "abandoned" download can keep
					// running and complete anyway - whichever side (this completion,
					// or awaitAll's timeout) claims first is the one outcome counted.
					if (!claimed.compareAndSet(false, true))
						return;
					stats.total.addAndGet(local.total.get());
					stats.downloaded.addAndGet(local.downloaded.get());
					stats.changed.addAndGet(local.changed.get());
					stats.skipped.addAndGet(local.skipped.get());
					stats.failed.addAndGet(local.failed.get());
					stats.missing.addAndGet(local.missing.get());
					stats.totalMillis.addAndGet(elapsed);
					recordOutageSignal(run, outage, local.connectIssue);
					try {
						int n = processed.incrementAndGet();
						if (n % 50 == 0 || n == total) {
							syncStats(run, stats);
							long avgMs = stats.totalMillis.get() / Math.max(1, n);
							// avgMs is per-drawing wall-clock time; drawings run fileWorkers-at-a-time
							// in parallel, so divide by that to get a real throughput-based ETA instead
							// of massively overestimating it.
							long etaMs = (avgMs * Math.max(0, total - n)) / Math.max(1, fileWorkers);
							log(run, "Files: " + n + "/" + total + " (" + stats.downloaded.get() + " new, "
									+ stats.changed.get() + " changed, " + stats.skipped.get() + " already, "
									+ stats.missing.get() + " missing on RDSO, " + stats.failed.get() + " failed) - avg "
									+ avgMs + "ms/drawing, ETA " + formatDuration(etaMs));
							heartbeat(run);
							// A cancel request may have landed on a *different* backend
							// instance than the one running this crawl (more than one
							// process can point at the same database) - the in-memory
							// flag alone only works when they're the same process, so
							// also pick it up from the run's own row periodically.
							if (isCancelRequestedInDb(run))
								cancelRequested.set(true);
						}
					} catch (Exception ignored) {
					}
				}));
			}
			awaitAll(run, futures, labels, ids, claims, stats, processed, true);
			syncStats(run, stats);
			checkCancelled(run);
			markRetryPhaseStarted(run);
			}

			// Retry drawings whose download failed transiently, in bounded rounds -
			// not literal recursion "until empty" (a drawing genuinely broken on
			// RDSO's end would loop forever). Each round queries
			// rdso_drawing.retry_pending fresh (durable, not an in-memory set) so a
			// restart mid-round picks the same query back up. persistRetryRound()
			// lets a resumed run continue the round count instead of restarting at
			// round 1. allowRequeue is true until the last permitted round, so a
			// still-transient failure there is finally recorded as a real failure.
			int startRound = retryRoundCount(run);
			for (int round = startRound + 1; round <= maxRetryRounds; round++) {
				List<Long> retry = drawings.findByRetryPendingTrue().stream().map(RdsoDrawing::getId).toList();
				if (retry.isEmpty())
					break;
				boolean lastRound = round == maxRetryRounds;
				final int roundNum = round;
				// Reflect the retry phase in the run row itself (not just the log) so
				// the UI can show "RUNNING - crawling failed files" instead of a bare
				// "RUNNING" that gives no sense of what's actually happening, and so
				// this round's counts are visible live instead of only at the very end.
				run.setPhase("RETRY");
				log(run, "Retry round " + round + "/" + maxRetryRounds + ": " + retry.size()
						+ " transiently-failed drawing(s)...");
				heartbeat(run);
				List<Future<?>> retryFutures = new ArrayList<>();
				List<String> retryLabels = new ArrayList<>();
				List<AtomicBoolean> retryClaims = new ArrayList<>();
				AtomicInteger retryProcessed = new AtomicInteger();
				int retryTotal = retry.size();
				for (Long drawingId : retry) {
					retryLabels.add("drawing #" + drawingId);
					AtomicBoolean claimed = new AtomicBoolean(false);
					retryClaims.add(claimed);
					retryFutures.add(pool.submit(() -> {
						if (!awaitOutageClear(run, outage))
							return;
						// Same task-local-then-merge pattern as the main wave.
						FileStats local = new FileStats();
						try {
							RdsoDrawing d = drawings.findById(drawingId).orElse(null);
							if (d != null) {
								stats.failed.decrementAndGet();
								downloadDrawingFiles(run, new DrawingRef(d.getId(), safeUri(d.getSourceUrl())),
										catalogRows, local, runStart, true, !lastRound);
							}
						} catch (Exception e) {
							local.failed.incrementAndGet();
							local.connectIssue = isConnectFailure(e);
							recordFileFailure(run, null, "drawing #" + drawingId, e.getMessage());
							log(run, "Retry failed for drawing " + drawingId + ": " + e.getMessage());
						}
						// Same straggler race as the main wave.
						if (!claimed.compareAndSet(false, true))
							return;
						recordOutageSignal(run, outage, local.connectIssue);
						stats.total.addAndGet(local.total.get());
						stats.downloaded.addAndGet(local.downloaded.get());
						stats.changed.addAndGet(local.changed.get());
						stats.skipped.addAndGet(local.skipped.get());
						stats.failed.addAndGet(local.failed.get());
						stats.missing.addAndGet(local.missing.get());
						// Mirror the main wave's periodic checkpoint so a long round's
						// progress is visible instead of looking like a hang.
						int n = retryProcessed.incrementAndGet();
						if (n % 50 == 0 || n == retryTotal) {
							syncStats(run, stats);
							log(run, "Retry round " + roundNum + "/" + maxRetryRounds + ": " + n + "/" + retryTotal
									+ " done (" + stats.downloaded.get() + " new, " + stats.changed.get()
									+ " changed, " + stats.skipped.get() + " already up to date, "
									+ stats.missing.get() + " missing on RDSO, " + stats.failed.get() + " failed)");
							heartbeat(run);
						}
					}));
				}
				awaitAll(run, retryFutures, retryLabels, retry, retryClaims, stats, retryProcessed, !lastRound);
				syncStats(run, stats);
				persistRetryRound(run, round);
				heartbeat(run);
				checkCancelled(run);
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
		int processedCount = Math.max(1, processed.get());
		log(run, "Files done: " + stats.downloaded.get() + " new, " + stats.changed.get() + " changed, "
				+ stats.skipped.get() + " already had a file, " + stats.missing.get() + " missing on RDSO, "
				+ stats.failed.get() + " failed. Took " + formatDuration(System.currentTimeMillis() - passStart)
				+ " (avg " + (stats.totalMillis.get() / processedCount) + "ms/drawing across " + fileWorkers
				+ " workers)."
				+ (stats.failed.get() > 0
						? " See GET /api/rdso/admin/crawl/runs/" + run.getId() + "/failed-files for the list."
						: ""));
	}

	/**
	 * Waits for every submitted task, but never longer than
	 * {@link #taskTimeoutSeconds} for any single one of them - an unbounded
	 * {@code Future.get()} blocks forever if a task never completes, freezing
	 * the whole loop even with every other worker idle.
	 */
	private void awaitAll(RdsoCrawlerRun run, List<Future<?>> futures, FileStats stats) {
		awaitAll(run, futures, null, null, null, stats, null, false);
	}

	/**
	 * @param labels    if not null, the drawing URL (or identifier) for each
	 *                  future at the same index, so an abandoned task records
	 *                  which drawing it was, not just a generic line.
	 * @param claims    if not null, the shared claim flag for each future at
	 *                  the same index - {@code compareAndSet(false, true)}
	 *                  before recording a timeout, so a straggler finishing
	 *                  just after (or before) is never double-counted on top
	 *                  of the timeout's own count. Needed because {@code
	 *                  Future.cancel(true)} doesn't reliably interrupt a
	 *                  thread blocked reading an HTTP response body.
	 * @param processed if not null, also advanced on a timeout, so an
	 *                  abandoned task's drawing still advances "Files: N/M",
	 *                  not just {@code stats.failed}.
	 */
	private void awaitAll(RdsoCrawlerRun run, List<Future<?>> futures, List<String> labels,
			List<Long> ids, List<AtomicBoolean> claims, FileStats stats, AtomicInteger processed,
			boolean allowRequeue) {
		for (int i = 0; i < futures.size(); i++) {
			// Checked between every future (not just at the progress-log cadence)
			// so a cancel is noticed as soon as the in-flight task finishes or
			// times out, and every not-yet-waited task is stopped immediately.
			if (cancelRequested.get() || isCancelRequestedInDb(run)) {
				cancelRequested.set(true);
				for (int j = i; j < futures.size(); j++)
					futures.get(j).cancel(true);
				break;
			}
			Future<?> f = futures.get(i);
			String label = labels != null && i < labels.size() ? labels.get(i) : null;
			Long id = ids != null && i < ids.size() ? ids.get(i) : null;
			AtomicBoolean claimed = claims != null && i < claims.size() ? claims.get(i) : null;
			try {
				f.get(taskTimeoutSeconds, TimeUnit.SECONDS);
			} catch (TimeoutException te) {
				f.cancel(true);
				if (claimed != null && !claimed.compareAndSet(false, true))
					// The task itself already claimed this drawing - it finished (and
					// recorded its own outcome) right around when this timeout fired.
					// Trust that instead of also recording a timeout for it.
					continue;
				stats.failed.incrementAndGet();
				if (processed != null)
					processed.incrementAndGet();
				String reason = "Task exceeded " + taskTimeoutSeconds + "s and was abandoned (RDSO did not respond in time)";
				// A task that never reaches its own catch block (JDK's
				// Future.cancel(true) doesn't reliably interrupt a blocked HTTP
				// read) still gets the same retry treatment as any other transient
				// failure, as long as this call allows another round - marked
				// durably here since the task itself never returned to do it.
				if (allowRequeue && id != null) {
					drawings.findById(id).ifPresent(d -> {
						d.setRetryPending(true);
						drawings.save(d);
					});
					log(run, "File task abandoned for " + (label != null ? label : "drawing #" + id) + ": " + reason
							+ ", will retry at end of pass");
				} else if (label != null) {
					log(run, "File task abandoned for " + label + ": " + reason);
					recordFileFailure(run, null, label, reason);
				} else {
					log(run, "A file task exceeded " + taskTimeoutSeconds + "s and was abandoned");
				}
			} catch (Exception ignored) {
				// The task already recorded its own failure before rethrowing, if any.
			}
		}
	}

	/**
	 * Same bounded wait as the other {@link #awaitAll}, for pass 1's parallel
	 * subhead-discovery tasks - no {@link FileStats} yet at that point, so
	 * nothing to increment on a timeout beyond the log line.
	 */
	private void awaitAll(RdsoCrawlerRun run, List<Future<?>> futures) {
		for (Future<?> f : futures) {
			try {
				f.get(catalogTaskTimeoutSeconds, TimeUnit.SECONDS);
			} catch (TimeoutException te) {
				f.cancel(true);
				log(run, "A subhead-discovery task exceeded " + catalogTaskTimeoutSeconds + "s and was abandoned");
			} catch (Exception ignored) {
				// discoverSubhead() already logs its own failure, if any.
			}
		}
	}

	/** Thread-safe file counters shared across the pass-2 download workers. */
	private static final class FileStats {
		final AtomicInteger total = new AtomicInteger();
		final AtomicInteger downloaded = new AtomicInteger();
		final AtomicInteger changed = new AtomicInteger();
		final AtomicInteger failed = new AtomicInteger();
		/**
		 * RDSO's page references a file but its server has no copy (404 / HTML) - not a
		 * crawler failure.
		 */
		final AtomicInteger missing = new AtomicInteger();
		/**
		 * Drawing already had a current file fetched during this run - skipped
		 * (resume).
		 */
		final AtomicInteger skipped = new AtomicInteger();
		/** Sum of per-drawing wall-clock time in pass 2, for the running average/ETA in the progress log. */
		final java.util.concurrent.atomic.AtomicLong totalMillis = new java.util.concurrent.atomic.AtomicLong();
		/**
		 * Set when this (task-local) instance's failure was a connection-level
		 * one (refused/timed out connecting at all) rather than a normal HTTP
		 * status or a slow-but-connected response. Read by the caller in
		 * runFilePass() right after this local instance is merged into the
		 * shared stats, to feed the outage detector - not meaningful on the
		 * long-lived shared FileStats itself, only on a task's own local one.
		 */
		boolean connectIssue = false;
	}

	/** Per-run outage-detection state - see {@link #awaitOutageClear}. */
	private static final class OutageGuard {
		final AtomicInteger consecutiveConnectFailures = new AtomicInteger();
		volatile long pausedUntilEpochMs = 0;
	}

	/** "2h 14m", "3m 05s", "42s" - whichever units the duration actually spans. */
	private static String formatDuration(long millis) {
		long totalSeconds = Math.max(0, millis) / 1000;
		long h = totalSeconds / 3600;
		long m = (totalSeconds % 3600) / 60;
		long s = totalSeconds % 60;
		if (h > 0)
			return h + "h " + m + "m";
		if (m > 0)
			return m + "m " + s + "s";
		return s + "s";
	}

	/**
	 * RDSO has no file for this drawing: a real 404/403/410/405, or the
	 * postback rendering HTML. Deliberately excludes HTTP 500 - that's a
	 * server error, not evidence the file is absent, and isTransient() treats
	 * it the same as 502/503/504 (worth a retry, not a permanent absence).
	 */
	private static boolean isMissingFile(Throwable e) {
		String m = String.valueOf(e.getMessage());
		return m.contains("HTTP 404") || m.contains("HTTP 403") || m.contains("HTTP 410")
				|| m.contains("HTTP 405") || m.toLowerCase().contains("html") || m.toLowerCase().contains("no pdf");
	}

	private void syncStats(RdsoCrawlerRun run, FileStats stats) {
		synchronized (run) {
			run.setTotalFiles(stats.total.get());
			run.setDownloadedFiles(stats.downloaded.get());
			run.setChangedFiles(stats.changed.get());
			run.setSkippedFiles(stats.skipped.get());
			run.setFailedFiles(stats.failed.get());
			run.setMissingFiles(stats.missing.get());
		}
	}

	/** Pass 1 unit of work: one subhead page and all the drawing rows on it. */
	private void discoverSubhead(RdsoCrawlerRun run, RdsoCategory category, LinkRef subLink,
			Map<Long, ObjectNode> catalogRows, Map<Long, DrawingRef> drawingRefs, AtomicInteger subCount,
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
					drawingRefs.putIfAbsent(drawing.getId(), new DrawingRef(drawing.getId(), drawingUrl));
				} catch (Exception e) {
					log(run, "Drawing failed " + drawingUrl + ": " + e.getMessage());
				}
			}
		} catch (Exception e) {
			log(run, "Subhead failed " + subUrl + ": " + e.getMessage());
		}
	}

	/**
	 * @param isRetryAttempt true whenever this call is from a retry round
	 *                       (always, not just the last one) - bypasses the
	 *                       resume-skip check below, since a retry must
	 *                       actually re-attempt the drawing regardless of
	 *                       whether it was already "checked" this run.
	 * @param allowRequeue   true unless this is the last retry round -
	 *                       whether a still-transient failure gets queued for
	 *                       another round or finally recorded as a real one.
	 */
	private void downloadDrawingFiles(RdsoCrawlerRun run, DrawingRef ref, Map<Long, ObjectNode> catalogRows,
			FileStats stats, Instant runStart, boolean isRetryAttempt, boolean allowRequeue) {
		RdsoDrawing drawing = drawings.findById(ref.drawingId()).orElse(null);
		if (drawing == null)
			return;
		// Resume / no-rework: skip a drawing already checked during this run
		// (checked against lastFileCheckAt, not the file's own timestamp - a
		// drawing RDSO has no file for never gets an RdsoFile row at all).
		// Always bypassed on a retry attempt, and never applied to a drawing
		// durably marked retry_pending - that flag means its last check wasn't
		// resolved, so skipping it here would strand it as a permanent failure.
		// Deliberately does NOT touch stats - a drawing must only ever be
		// counted once across a run's whole lifetime, however many times it
		// restarts; incrementing anything here would double-count it on every
		// subsequent resume.
		if (runStart != null && !isRetryAttempt && !drawing.isRetryPending()) {
			if (drawing.getLastFileCheckAt() != null && !drawing.getLastFileCheckAt().isBefore(runStart))
				return;
		}
		try {
			// Reset once per drawing per attempt, before any of its file(s) are
			// processed - a drawing can have more than one file, and each file's
			// outcome below only ever flips this back to true, never to false, so
			// a drawing with e.g. two files where one still fails stays correctly
			// marked pending even though the other one just succeeded.
			drawing.setRetryPending(false);
			Document drawingPage;
			try {
				drawingPage = getHtml(ref.drawingUrl(), Math.max(fileTimeoutSeconds * 2, 20));
			} catch (Exception e) {
				// The drawing page itself (not yet a file) failed to load - classify
				// and log it the same way a file failure is.
				stats.total.incrementAndGet();
				stats.connectIssue = isConnectFailure(e);
				if (isMissingFile(e)) {
					stats.missing.incrementAndGet();
				} else if (allowRequeue && isTransient(e)) {
					stats.failed.incrementAndGet();
					drawing.setRetryPending(true);
					// Counted as failed above so the live "Files: N/M" total stays
					// accurate, but this is provisional - queued for the one retry pass
					// at the end of all drawings. Log the reason now too (instead of
					// only on a second failure) so "N failed" in the progress line is
					// never a bare number with no explanation anywhere in the log.
					log(run, "Drawing " + ref.drawingUrl() + " failed (" + e.getMessage() + "), will retry at end of pass");
				} else {
					stats.failed.incrementAndGet();
					recordFileFailure(run, drawing, ref.drawingUrl().toString(), e.getMessage());
				}
				return;
			}
			if (drawing.getDescription() == null || drawing.getDescription().isBlank()) {
				String desc = drawingDescription(drawingPage);
				if (desc != null && !desc.isBlank()) {
					drawing.setDescription(desc.trim());
					drawings.save(drawing);
				}
			}
			ObjectNode row = catalogRows.get(drawing.getId());
			ArrayNode fileUrls = row != null && row.get("files") instanceof ArrayNode a ? a
					: objectMapper.createArrayNode();
			synchronized (fileUrls) {
				// On this RDSO deployment the drawing file is served ONLY through the
				// __doPostBack('...lnkPdfFile') control - the uploadedDrawing/*.pdf
				// path the page also shows is a hopeful link the server 404s. So if
				// a postback control exists, use it exclusively; only fall back to
				// direct file URLs when there is no postback (e.g. image drawings).
				String pdfPostbackTarget = skipPostback ? null : findPdfPostbackTarget(drawingPage);
				if (pdfPostbackTarget != null) {
					processPostbackFile(run, drawing, drawingPage, ref.drawingUrl(), pdfPostbackTarget, fileUrls, stats,
							allowRequeue);
				} else {
					List<URI> links = fileLinks(drawingPage, ref.drawingUrl());
					if (links.isEmpty()) {
						// No postback control and no static file link at all - RDSO has
						// nothing for this drawing. Count it as missing explicitly instead
						// of silently skipping it: downloaded + changed + missing + failed
						// must add up to the total drawing count, or "how many drawings did
						// we actually account for" can't be trusted from the summary alone.
						stats.total.incrementAndGet();
						stats.missing.incrementAndGet();
					} else {
						for (URI fileUrl : links) {
							fileUrls.add(fileUrl.toString());
							processFile(run, drawing, fileUrl, stats, allowRequeue);
						}
					}
				}
			}
		} finally {
			// Marks this drawing checked this run regardless of outcome, so
			// resume-skip above recognizes it next time even if this attempt
			// found no file to save.
			drawing.setLastFileCheckAt(Instant.now());
			drawings.save(drawing);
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
	 * Downloads one static drawing file. No HEAD probe (the RDSO host rejects HEAD
	 * for most files) - a single GET, made conditional with If-None-Match /
	 * If-Modified-Since when we already hold a current copy so an unchanged file
	 * costs one cheap 304. Transient failures (timeout, 429, 5xx) are queued for
	 * one retry when {@code queueRetry} is true.
	 */
	private void processFile(RdsoCrawlerRun run, RdsoDrawing drawing, URI uri, FileStats stats, boolean queueRetry) {
		stats.total.incrementAndGet();
		Path temp = null;
		try {
			var current = files.findFirstByDrawingIdAndCurrentTrue(drawing.getId()).orElse(null);
			// The DB row can say "current" while the bytes are gone from this disk -
			// deleted, or downloaded by a different machine/process. Conditional GET
			// and the SHA-match short-circuit below both trust `current` blindly, so
			// detect that case here and force a full re-download instead of letting
			// it 304/"unchanged" itself forever.
			boolean missingOnDisk = current != null
					&& !Files.isRegularFile(storageRoot.resolve(current.getStoredRelativePath()).normalize());
			if (missingOnDisk)
				log(run, "Current file for drawing " + drawing.getId() + " is missing on disk - re-downloading " + uri);
			HttpResponse<InputStream> response = fileGet(uri, missingOnDisk ? null : current);
			if (response.statusCode() == 304) {
				if (current != null) {
					current.setLastCheckedAt(Instant.now());
					files.save(current);
				}
				// Unchanged since the last time this file was fetched - not a new
				// download, but still a real, accounted-for outcome. Without this,
				// "downloaded + changed + missing + failed" silently undercounts the
				// total whenever a drawing was already crawled before (e.g. a repeat
				// run over data that wasn't erased in between).
				stats.skipped.incrementAndGet();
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
			if (size == 0)
				// A 200 with an empty body is not a real drawing - RDSO returns this for
				// some flaky/expired requests. Saving it would leave a "current" file
				// that opens to nothing in the viewer, so treat it as a failure instead
				// (one retry, same as any other transient error).
				throw new IllegalStateException("Empty response body (0 bytes)");
			String sha = hex(digest.digest());
			if (current != null && !missingOnDisk && sha.equals(current.getSha256())) {
				Files.deleteIfExists(temp);
				current.setEtag(etag);
				current.setLastModified(modified);
				current.setLastCheckedAt(Instant.now());
				files.save(current);
				stats.skipped.incrementAndGet();
				return;
			}
			// See the matching comment in processPostbackFile(): a row for this
			// exact (source_url, sha256) may already exist (most often `current`
			// itself, revived here after missingOnDisk forced a re-download of
			// otherwise-unchanged content) - revive it instead of inserting a
			// duplicate that would collide with uk_rdso_file_version and leave the
			// drawing with zero current rows after archiveAllCurrent() below.
			RdsoFile existing = files.findBySourceUrlAndSha256(uri.toString(), sha).orElse(null);
			String safe = sanitize(fileName(uri));
			Path relative = existing != null ? Paths.get(existing.getStoredRelativePath())
					: Paths.get("drawings", String.valueOf(drawing.getId()), sha + "-" + safe);
			Path target = storageRoot.resolve(relative).normalize();
			if (!target.startsWith(storageRoot))
				throw new IllegalStateException("Invalid storage path");
			Files.createDirectories(target.getParent());
			Files.move(temp, target, StandardCopyOption.ATOMIC_MOVE, StandardCopyOption.REPLACE_EXISTING);
			archiveAllCurrent(drawing);
			RdsoFile row = existing != null ? existing : new RdsoFile();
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
			if (existing != null)
				stats.skipped.incrementAndGet();
			else if (current == null)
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
			stats.connectIssue = isConnectFailure(e);
			if (isMissingFile(e)) {
				stats.missing.incrementAndGet();
			} else if (e instanceof DataIntegrityViolationException) {
				// Belt-and-suspenders on top of the drawingRefs dedup in crawl(): if
				// this exact (source_url, sha256) ever gets inserted twice anyway
				// (e.g. a resumed run re-processing a drawing another attempt already
				// finished), the loser hits uk_rdso_file_version - that means we
				// already have the file, not that the download failed.
				stats.skipped.incrementAndGet();
			} else if (queueRetry && isTransient(e)) {
				stats.failed.incrementAndGet();
				drawing.setRetryPending(true);
				log(run, "File " + uri + " failed (" + e.getMessage() + "), will retry at end of pass");
			} else {
				stats.failed.incrementAndGet();
				recordFileFailure(run, drawing, uri.toString(), e.getMessage());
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

	/**
	 * Sends an already-built request (used for the {@code __doPostBack} POST
	 * that streams the actual PDF) with the same retry-on-transient-error
	 * treatment as {@link #fileGet}: an {@code IOException} from {@code
	 * http.send()} itself (timeout, dropped connection, short body) or a
	 * 429/502/503/504 status gets one extra attempt instead of failing
	 * immediately. Capped at the same 2 attempts as {@code fileGet} so the
	 * worst case (page fetch + two postback attempts) stays inside {@code
	 * task-timeout-seconds}.
	 */
	private HttpResponse<InputStream> postSend(HttpRequest request) throws Exception {
		Exception last = null;
		for (int attempt = 1; attempt <= Math.min(2, maxRetries); attempt++) {
			try {
				HttpResponse<InputStream> r = http.send(request, HttpResponse.BodyHandlers.ofInputStream());
				int s = r.statusCode();
				if (s >= 200 && s < 300)
					return r;
				r.body().close();
				// 500 is retried too, same as fileGet() - it's RDSO's server erroring
				// under load, not evidence the file doesn't exist (isMissingFile()
				// deliberately excludes it for the same reason).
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
				|| m.contains("http 429") || m.contains("http 500") || m.contains("http 502") || m.contains("http 503")
				|| m.contains("http 504") || m.contains("connection reset") || m.contains("goaway")
				|| m.contains("eof") || m.contains("empty response");
	}

	/**
	 * A connection-level failure - RDSO refusing or not answering the TCP
	 * connection at all - as opposed to a slow-but-connected response, a bad
	 * HTTP status, or a dropped-mid-transfer body. This is the specific signal
	 * {@link #awaitOutageClear} watches for: a burst of these in a row across
	 * different drawings means RDSO itself is down, not that one drawing is
	 * unlucky - continuing to submit new attempts into that just burns through
	 * the rest of the queue hitting the same wall.
	 */
	private boolean isConnectFailure(Throwable e) {
		if (e instanceof java.net.http.HttpConnectTimeoutException || e instanceof java.net.ConnectException)
			return true;
		String m = String.valueOf(e.getMessage()).toLowerCase();
		return m.contains("connect timed out") || m.contains("connection refused");
	}

	/**
	 * Blocks the calling task until either {@code outage.pausedUntilEpochMs}
	 * has passed, or cancellation is requested. Deliberately does not run a
	 * separate reachability probe - once the pause elapses, this just lets the
	 * task make its normal attempt, which doubles as the "is RDSO back yet"
	 * check: if it succeeds (or fails for some other reason), the outage
	 * counter resets to 0 in runFilePass's caller; if RDSO is still down, this
	 * attempt fails the same way, the counter re-crosses the threshold, and a
	 * fresh pause starts - self-correcting without any extra machinery.
	 *
	 * @return false if cancelled while waiting (caller should abandon the task)
	 */
	private boolean awaitOutageClear(RdsoCrawlerRun run, OutageGuard outage) {
		if (outage.pausedUntilEpochMs <= System.currentTimeMillis())
			return true;
		while (outage.pausedUntilEpochMs > System.currentTimeMillis()) {
			if (cancelRequested.get() || isCancelRequestedInDb(run))
				return false;
			try {
				Thread.sleep(Math.min(5000L, Math.max(0L, outage.pausedUntilEpochMs - System.currentTimeMillis())));
			} catch (InterruptedException ie) {
				Thread.currentThread().interrupt();
				return false;
			}
		}
		return true;
	}

	/**
	 * Called once per completed task in runFilePass, after merging a task-local
	 * FileStats into the shared one. Feeds {@link #isConnectFailure} outcomes
	 * into the shared outage counter, and triggers a pause once
	 * {@code outageDetectCount} of them have happened in a row with no other
	 * kind of outcome in between (any success, missing-classification, or
	 * other failure type resets the streak - only a sustained run of nothing
	 * but connection failures looks like a real outage).
	 */
	private void recordOutageSignal(RdsoCrawlerRun run, OutageGuard outage, boolean connectIssue) {
		if (!connectIssue) {
			outage.consecutiveConnectFailures.set(0);
			return;
		}
		int count = outage.consecutiveConnectFailures.incrementAndGet();
		if (count >= outageDetectCount && outage.pausedUntilEpochMs < System.currentTimeMillis()) {
			outage.pausedUntilEpochMs = System.currentTimeMillis() + outagePauseMillis;
			log(run, count + " connection failures in a row - RDSO looks unreachable, pausing new attempts for "
					+ (outagePauseMillis / 60_000) + " minute(s) before trying again");
		}
	}

	private static final Pattern POSTBACK_TARGET_PATTERN = Pattern.compile("__doPostBack\\('([^']+)',\\s*''\\)");

	/**
	 * The real download on this site is not a static file URL: the "to the PDF!"
	 * link is an ASP.NET WebForms postback (__doPostBack) that streams the PDF as
	 * the response to a POST back to the same page. Detect that control so
	 * processPostbackFile can replay the postback.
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
	 * Replays an ASP.NET WebForms postback (submitting every current form field
	 * plus __EVENTTARGET/__EVENTARGUMENT, exactly as a real postback would) to
	 * download the file the "to the PDF!" control streams back. There is no static
	 * URL for this file, so change detection is done by comparing the freshly
	 * downloaded SHA-256 against the current file's hash instead of HEAD-based
	 * ETag/Last-Modified/Content-Length.
	 */
	private void processPostbackFile(RdsoCrawlerRun run, RdsoDrawing drawing, Document drawingPage, URI drawingUrl,
			String eventTarget, ArrayNode fileUrls, FileStats stats, boolean queueRetry) {
		stats.total.incrementAndGet();
		String pseudoUrl = drawingUrl + "#" + eventTarget;
		fileUrls.add(pseudoUrl);
		Path temp = null;
		try {
			String body = buildPostbackBody(drawingPage, eventTarget);
			// This is the real file download (a multi-MB PDF stream), so it gets its
			// own, longer-than-fileTimeoutSeconds budget - but bounded, not the full
			// (and much longer) read-timeout-seconds used elsewhere for page fetches.
			HttpRequest request = HttpRequest.newBuilder(drawingUrl).timeout(Duration.ofSeconds(postbackTimeoutSeconds))
					.header("Content-Type", "application/x-www-form-urlencoded")
					.header("Referer", drawingUrl.toString()).header("User-Agent", USER_AGENT)
					.POST(HttpRequest.BodyPublishers.ofString(body)).build();
			// postSend() applies the same retry-on-IOException/502/503/504
			// treatment as fileGet() does for the rarer static-file case.
			HttpResponse<InputStream> response = postSend(request);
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
			// Matches processFile()'s buffer size.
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
			if (size == 0)
				throw new IllegalStateException("Empty response body (0 bytes)");
			String sha = hex(digest.digest());
			var current = files.findFirstByDrawingIdAndCurrentTrue(drawing.getId()).orElse(null);
			// Same disk-vs-DB check as processFile().
			boolean missingOnDisk = current != null
					&& !Files.isRegularFile(storageRoot.resolve(current.getStoredRelativePath()).normalize());
			if (missingOnDisk)
				log(run, "Current file for drawing " + drawing.getId() + " is missing on disk - re-downloading " + pseudoUrl);
			if (current != null && !missingOnDisk && sha.equals(current.getSha256())) {
				Files.deleteIfExists(temp);
				current.setLastCheckedAt(Instant.now());
				files.save(current);
				// Same accounting fix as processFile(): unchanged is a real outcome,
				// not a silent no-op - count it so the progress buckets keep summing
				// to the total.
				stats.skipped.incrementAndGet();
				return;
			}
			// A row for this exact (source_url, sha256) may already exist - most
			// often `current` itself, when missingOnDisk forced this re-download of
			// otherwise-unchanged content, occasionally an older archived row if
			// RDSO reverted to previously-seen bytes. uk_rdso_file_version is
			// unique on that pair, so inserting a fresh row here would violate it -
			// and archiveAllCurrent() below would already have archived `current`
			// by the time that insert failed (caught further down as a
			// DataIntegrityViolationException, counted as skipped), leaving the
			// drawing with zero current rows even though the file was, at that
			// point, correctly restored to disk by the move below. Revive the
			// existing row instead of colliding with it.
			RdsoFile existing = files.findBySourceUrlAndSha256(pseudoUrl, sha).orElse(null);
			String filename = contentDispositionFilename(response)
					.orElseGet(() -> sanitize(drawing.getDrawingKey() + ".pdf"));
			String safe = sanitize(filename);
			Path relative = existing != null ? Paths.get(existing.getStoredRelativePath())
					: Paths.get("drawings", String.valueOf(drawing.getId()), sha + "-" + safe);
			Path target = storageRoot.resolve(relative).normalize();
			if (!target.startsWith(storageRoot))
				throw new IllegalStateException("Invalid storage path");
			Files.createDirectories(target.getParent());
			Files.move(temp, target, StandardCopyOption.ATOMIC_MOVE, StandardCopyOption.REPLACE_EXISTING);
			archiveAllCurrent(drawing);
			RdsoFile row = existing != null ? existing : new RdsoFile();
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
			if (existing != null)
				stats.skipped.incrementAndGet();
			else if (current == null)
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
			stats.connectIssue = isConnectFailure(e);
			if (isMissingFile(e)) {
				// RDSO simply has no file for this drawing - not a crawler error.
				stats.missing.incrementAndGet();
			} else if (e instanceof DataIntegrityViolationException) {
				// See the matching comment in processFile() - a concurrent task
				// already saved this exact file; not a failure.
				stats.skipped.incrementAndGet();
			} else if (queueRetry && isTransient(e)) {
				stats.failed.incrementAndGet();
				drawing.setRetryPending(true);
				log(run, "File " + pseudoUrl + " failed (" + e.getMessage() + "), will retry at end of pass");
			} else {
				stats.failed.incrementAndGet();
				recordFileFailure(run, drawing, pseudoUrl, e.getMessage());
			}
		}
	}

	/**
	 * Finds a real PDF URL inside a viewer/HTML page - an embed / iframe / object
	 * source, an anchor to a .pdf, a hidden hndfilepath field, or a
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
			String value = selected != null ? selected.attr("value")
					: (!options.isEmpty() ? options.first().attr("value") : "");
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
			body.append(URLEncoder.encode(entry.getKey(), StandardCharsets.UTF_8)).append('=').append(
					URLEncoder.encode(entry.getValue() == null ? "" : entry.getValue(), StandardCharsets.UTF_8));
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
	 * Reachability gate for the very first request of a crawl. A normal page fetch
	 * ({@link #getHtml(URI)}) retries {@code maxRetries} times at
	 * {@code readTimeoutSeconds} each - appropriate for one flaky page mid-walk,
	 * but if the whole RDSO site is down that adds up to several minutes before the
	 * run fails with a generic error. This does one attempt, capped at 20s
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
			throw new IllegalStateException(
					"RDSO site (" + entry.getHost() + ") is not responding - it did not answer within " + probeTimeout
							+ "s. The source server is most likely down; try the crawl again later.");
		}
	}

	/**
	 * Pass 1 (category/subhead pages): does NOT retry a 500 - see the
	 * 4-arg overload's comment for why. This is the only overload pass 1
	 * calls (via {@link #getHtml(URI)}), at the long {@code readTimeoutSeconds}
	 * (130s) budget.
	 */
	private <T> HttpResponse<T> request(URI uri, HttpResponse.BodyHandler<T> handler, String method) throws Exception {
		return request(uri, handler, method, readTimeoutSeconds, false);
	}

	/** Pass 2 (drawing pages): retries a 500 too - see the retryOn500 overload's comment. */
	private <T> HttpResponse<T> request(URI uri, HttpResponse.BodyHandler<T> handler, String method, int timeoutSeconds)
			throws Exception {
		return request(uri, handler, method, timeoutSeconds, true);
	}

	/**
	 * @param retryOn500 pass 2's drawing-page fetch retries a 500 (common
	 *                    under contention there, with a short per-attempt
	 *                    timeout) - same treatment postSend() gives the
	 *                    postback download. Pass 1 deliberately does not: it
	 *                    runs at the much longer readTimeoutSeconds budget, so
	 *                    retrying a 500 there would cost up to maxRetries x
	 *                    that budget for one subhead page.
	 */
	private <T> HttpResponse<T> request(URI uri, HttpResponse.BodyHandler<T> handler, String method, int timeoutSeconds,
			boolean retryOn500) throws Exception {
		Exception last = null;
		for (int attempt = 1; attempt <= maxRetries; attempt++) {
			HttpRequest request = HttpRequest.newBuilder(uri).timeout(Duration.ofSeconds(timeoutSeconds))
					.header("User-Agent", USER_AGENT).method(method, HttpRequest.BodyPublishers.noBody()).build();
			try {
				HttpResponse<T> response = http.send(request, handler);
				int status = response.statusCode();
				if (status >= 200 && status < 300)
					return response;
				// 502/503/504 are gateway/server hiccups on RDSO's end, and 429 is a
				// rate limit - all worth spending the retry budget on regardless of
				// caller. 500 is only retried when retryOn500 says so (see above).
				// Anything else (404, 403, ...) is a real "this page doesn't exist"
				// and should fail immediately, not retry.
				boolean retryable = status == 429 || status == 502 || status == 503 || status == 504
						|| (retryOn500 && status == 500);
				if (!retryable)
					throw new IllegalStateException("HTTP " + status);
				last = new IllegalStateException("HTTP " + status);
			} catch (java.io.IOException ioe) {
				// http.send() itself throwing - a connection timeout, a
				// dropped/reset connection, or a short body - retried the same
				// as a retryable status code.
				last = ioe;
			}
			if (attempt < maxRetries)
				Thread.sleep(Math.min(10000L, 500L * attempt));
		}
		throw last != null ? last : new IllegalStateException("Remote request failed after retries");
	}

	private Document getHtml(URI uri) throws Exception {
		return Jsoup.parse(request(uri, HttpResponse.BodyHandlers.ofString(), "GET").body(), uri.toString());
	}

	/**
	 * Like {@link #getHtml(URI)} but with a bounded timeout - used for the pass-2
	 * drawing pages so a slow RDSO page can't stall a worker for
	 * {@code readTimeoutSeconds}.
	 */
	private Document getHtml(URI uri, int timeoutSeconds) throws Exception {
		return Jsoup.parse(request(uri, HttpResponse.BodyHandlers.ofString(), "GET", timeoutSeconds).body(),
				uri.toString());
	}

	/**
	 * A discovered link. {@code text} is the anchor text; {@code trailingText} is
	 * the plain text that immediately follows the anchor in the markup. On the RDSO
	 * subhead page (frmDrawing.aspx) each drawing is rendered as
	 * {@code <a href="frmDrawingView...">BA-11151</a> General arrangement<br>
	 * }, so the drawing number is the anchor text and the human title is the
	 * trailing text.
	 */
	private record LinkRef(URI url, String text, String trailingText) {
	}

	/**
	 * The RDSO entry page (frmLink.aspx) is the least predictable page in the
	 * hierarchy across deployments, so category discovery tries several strategies
	 * in order and logs what each one found. The first strategy that yields more
	 * than one link wins; if only strategy would give exactly one, the union of all
	 * strategies is used so a partial match still beats nothing.
	 *
	 * If this still returns just one category on the live site, capture the real
	 * frmLink.aspx HTML and add the matching selector here - every other hop
	 * (subhead, drawing, title) was fitted to real HTML the same way.
	 */
	private List<LinkRef> discoverCategoryLinks(RdsoCrawlerRun run, Document page, URI base) {
		List<Map.Entry<String, List<LinkRef>>> strategies = new ArrayList<>();
		strategies.add(Map.entry("div.descrip2 a", selectedLinks(page, base, "div.descrip2 a[href]")));
		strategies.add(Map.entry("div.descrip1 a", selectedLinks(page, base, "div.descrip1 a[href]")));
		strategies.add(Map.entry("a[href*=frmSubHead]", selectedLinks(page, base, "a[href*='frmSubHead']")));
		strategies.add(
				Map.entry("a[href*=frmDrawing.aspx] (no s=)", selectedLinks(page, base, "a[href*='frmDrawing.aspx']")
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
			String dump = page.select("a[href]").stream().map(a -> "'" + a.text().trim() + "' -> " + a.absUrl("href"))
					.filter(x -> !x.endsWith("-> ")).distinct().limit(60).reduce((a, b) -> a + "\n    " + b)
					.orElse("(no anchors)");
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
	 * <li>{@code <input id="ctl00_cntBody_hndfilepath" value=
	 * "uploadedDrawing/x.jpg">} - image drawings; the literal string {@code "no"}
	 * for PDF drawings;</li>
	 * <li>{@code <input id="ctl00_cntBody_hdnDownldFile" value=
	 * "D:/.../Drawing/uploadedDrawing/10424-R.pdf">} (a server-side Windows path,
	 * backslashes in the real markup) - only its file name is useful.</li>
	 * </ul>
	 *
	 * Every source is reduced to a bare file name, producing one clean URL per
	 * file instead of mangled/duplicate candidates.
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
	 * {@code uploadedDrawing/<filename>} relative path, or null if the value is not
	 * a drawing file ("no", an icon, no recognised extension).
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
	 * number link. The real markup nests the link inside inline wrappers and puts
	 * the title as loose text on the row container:
	 *
	 * <pre>
	 * &lt;div class="descrip1"&gt;&lt;u&gt;&lt;img/&gt;&amp;nbsp;&lt;a href='frmDrawingView.aspx?h=70'&gt;BA-11151&lt;/a&gt;&lt;/u&gt;
	 *    General arrangement&lt;/div&gt;
	 * </pre>
	 *
	 * so the title is the {@code div.descrip1} own-text (the text directly in that
	 * div, excluding the {@code <u>}/{@code <a>}/{@code <img>} children). A simpler
	 * layout ({@code <a>BA-11151</a> General arrangement<br>
	 * }) is handled by reading the text node(s) right after the anchor.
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
	 * Extracts the clean drawing number from link text such as "BA-11341 (General
	 * arrangement)" -> "BA-11341". The parenthetical description is intentionally
	 * dropped, not shown anywhere in the UI. Text with no parenthetical (e.g.
	 * "RDSO/B-1523") is used as-is.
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
	 * Best available name for a category / subhead page. The RDSO pages carry the
	 * authoritative name in a breadcrumb label span whose id contains "lblItem"
	 * (category) or "lblSubHead" (subhead), e.g. {@code <span id=
	 * "ctl00_ContentPlaceHolder1_lblSubHead">76.2m BGML loading riveted</span>}.
	 * That is preferred over the (sometimes truncated) text of the link we
	 * followed; the page &lt;title&gt; on this site is a useless constant ("::
	 * Research Design and Standards Organisation ::") so it is only a last resort
	 * before the URL path.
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

	private static int nz(Integer value) {
		return value == null ? 0 : value;
	}

	/**
	 * Archives every file currently marked "current" for a drawing, not just
	 * the single one a plain lookup happens to return - there should only
	 * ever be one, but calling this before every insert of a new current row
	 * makes that invariant self-healing on the drawing's next download
	 * regardless of how it got broken.
	 */
	private void archiveAllCurrent(RdsoDrawing drawing) {
		for (RdsoFile f : files.findByDrawingIdAndCurrentTrueOrderByOriginalFileName(drawing.getId())) {
			f.setCurrent(false);
			f.setArchived(true);
			files.save(f);
		}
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
			String next = (old == null ? "" : old + "\n") + istNow() + " " + line;
			run.setLogTail(
					next.length() > MAX_LOG_TAIL_CHARS ? next.substring(next.length() - MAX_LOG_TAIL_CHARS) : next);
		}
	}

	/**
	 * Records a file that permanently failed to download: a one-line summary
	 * in the run's rolling log, plus a durable row in a dedicated per-run CSV
	 * under {@code storage-root/logs/}. The rolling {@code log_tail} is capped
	 * (see {@link #MAX_LOG_TAIL_CHARS}) and gets overwritten on a long run, so
	 * it alone is not a reliable place to find "which files failed" - the CSV
	 * is. See {@link #getFailedFilesCsv(Long)}.
	 */
	private void recordFileFailure(RdsoCrawlerRun run, RdsoDrawing drawing, String url, String reason) {
		log(run, "File failed " + url + ": " + reason);
		writeFailedFileRecord(run.getId(), drawing == null ? null : drawing.getId(),
				drawing == null ? null : drawing.getDrawingKey(), url, reason);
	}

	private synchronized void writeFailedFileRecord(Long runId, Long drawingId, String drawingKey, String url,
			String reason) {
		try {
			Path dir = storageRoot.resolve("logs");
			Files.createDirectories(dir);
			Path file = dir.resolve("failed-files-run-" + runId + ".csv");
			boolean isNew = !Files.exists(file);
			StringBuilder out = new StringBuilder();
			if (isNew)
				out.append("timestamp,drawing_id,drawing_key,url,reason").append(System.lineSeparator());
			out.append(istNow()).append(',').append(drawingId == null ? "" : drawingId).append(',')
					.append(csv(drawingKey)).append(',').append(csv(url)).append(',').append(csv(reason))
					.append(System.lineSeparator());
			Files.writeString(file, out.toString(), StandardCharsets.UTF_8, StandardOpenOption.CREATE,
					StandardOpenOption.APPEND);
		} catch (Exception ignored) {
			// Best-effort - a logging failure must never break the crawl.
		}
	}

	private static String csv(String value) {
		return value == null ? "" : "\"" + value.replace("\"", "\"\"") + "\"";
	}

	/** The durable failed-files CSV for one run - empty if there were none. */
	public String getFailedFilesCsv(Long runId) {
		try {
			Path file = storageRoot.resolve("logs").resolve("failed-files-run-" + runId + ".csv");
			return Files.isRegularFile(file) ? Files.readString(file, StandardCharsets.UTF_8) : "";
		} catch (Exception e) {
			return "";
		}
	}

	public List<RdsoCrawlerRun> recentRuns() {
		return runs.findTop50ByOrderByQueuedAtDesc();
	}

	public RdsoCrawlerRun get(Long id) {
		return runs.findById(id).orElseThrow();
	}
}
