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
import java.util.concurrent.atomic.AtomicBoolean;
import org.jsoup.Jsoup;
import org.jsoup.nodes.Document;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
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
	private final HttpClient http;
	private final AtomicBoolean active = new AtomicBoolean(false);
	private final ObjectMapper objectMapper;

	public RdsoCrawlerService(RdsoCrawlerRunRepository runs, RdsoCategoryRepository categories,
			RdsoSubheadRepository subheads, RdsoDrawingRepository drawings, RdsoFileRepository files,
			@Value("${rdso.crawler.storage-root:${file.upload-dir}/rdso}") String storageRoot,
			@Value("${rdso.crawler.entry-url:}") String entryUrl,
			@Value("${rdso.crawler.allowed-host:}") String allowedHost,
			@Value("${rdso.crawler.max-retries:3}") int maxRetries,
			@Value("${rdso.crawler.connect-timeout-seconds:30}") int connectTimeout,
			@Value("${rdso.crawler.read-timeout-seconds:120}") int readTimeoutSeconds,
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
		this.maxBytes = Math.max(1024 * 1024, maxBytes);
		this.objectMapper = objectMapper;
		this.http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(connectTimeout))
				.followRedirects(HttpClient.Redirect.NORMAL).build();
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

	@Transactional
	public void execute(Long runId) {
		var run = runs.findById(runId).orElseThrow();
		try {
			run.setStatus("RUNNING");
			run.setStartedAt(Instant.now());
			heartbeat(run);
			log(run, "Crawler started");
			if (entryUrl.isBlank())
				throw new IllegalStateException("RDSO_ENTRY_URL/rdso.crawler.entry-url is not configured");
			Files.createDirectories(storageRoot);
			ArrayNode catalog = objectMapper.createArrayNode();
			crawl(run, catalog);
			writeCatalog(catalog);
			run.setStatus("SUCCEEDED");
			log(run, "Crawler completed");
		} catch (Exception e) {
			run.setStatus("FAILED");
			run.setErrorMessage(e.getMessage());
			log(run, "ERROR: " + e.getMessage());
		} finally {
			run.setFinishedAt(Instant.now());
			heartbeat(run);
			runs.save(run);
			active.set(false);
		}
	}

	private void crawl(RdsoCrawlerRun run, ArrayNode catalog) throws Exception {
		URI entry = safeUri(entryUrl);
		Document home = getHtml(entry);
		List<URI> first = categoryLinks(home, entry);
		int categoryCount = 0;
		for (URI categoryUrl : first) {
			categoryCount++;
			if (categoryCount > 1000)
				break;
			Document categoryPage = getHtml(categoryUrl);
			RdsoCategory category = categories.findBySourceUrl(categoryUrl.toString()).orElseGet(RdsoCategory::new);
			category.setName(label(categoryPage, categoryUrl));
			category.setSourceUrl(categoryUrl.toString());
			category.setLastCheckedAt(Instant.now());
			category = categories.save(category);
			run.setTotalCategories(categoryCount);
			heartbeat(run);
			for (URI subUrl : subheadLinks(categoryPage, categoryUrl)) {
				Document subPage = getHtml(subUrl);
				RdsoSubhead sub = subheads.findBySourceUrl(subUrl.toString()).orElseGet(RdsoSubhead::new);
				sub.setCategory(category);
				sub.setName(label(subPage, subUrl));
				sub.setSourceUrl(subUrl.toString());
				sub.setLastCheckedAt(Instant.now());
				sub = subheads.save(sub);
				run.setTotalSubheads(run.getTotalSubheads() + 1);
				for (URI drawingUrl : drawingLinks(subPage, subUrl)) {
					Document drawingPage = getHtml(drawingUrl);
					String key = drawingUrl.toString();
					RdsoDrawing drawing = drawings.findBySourceUrl(key).orElseGet(RdsoDrawing::new);
					drawing.setSubhead(sub);
					drawing.setDrawingKey(key);
					drawing.setName(label(drawingPage, drawingUrl));
					drawing.setSourceUrl(key);
					drawing.setLastCheckedAt(Instant.now());
					drawing = drawings.save(drawing);
					var catalogRow = objectMapper.createObjectNode();
					catalogRow.put("category", category.getName());
					catalogRow.put("subhead", sub.getName());
					catalogRow.put("drawing_id", drawing.getDrawingKey());
					catalogRow.put("name", drawing.getName());
					catalogRow.put("description", drawing.getDescription() == null ? "" : drawing.getDescription());
					catalogRow.put("source_url", drawing.getSourceUrl());
					run.setTotalDrawings(run.getTotalDrawings() + 1);
					ArrayNode fileUrls = catalogRow.putArray("files");
					for (URI fileUrl : fileLinks(drawingPage, drawingUrl)) {
						fileUrls.add(fileUrl.toString());
						processFile(run, drawing, fileUrl);
					}
					catalog.add(catalogRow);
					heartbeat(run);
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

	private void processFile(RdsoCrawlerRun run, RdsoDrawing drawing, URI uri) {
		run.setTotalFiles(run.getTotalFiles() + 1);
		Path temp = null;
		try {
			HttpResponse<Void> head = request(uri, HttpResponse.BodyHandlers.discarding(), "HEAD");
			String etag = head.headers().firstValue("ETag").orElse(null);
			String modified = head.headers().firstValue("Last-Modified").orElse(null);
			long length = head.headers().firstValueAsLong("Content-Length").orElse(-1L);
			var current = files.findFirstByDrawingIdAndCurrentTrue(drawing.getId()).orElse(null);
			if (current != null && (etag != null || modified != null || length >= 0)
					&& Objects.equals(etag, current.getEtag()) && Objects.equals(modified, current.getLastModified())
					&& (length < 0 || Objects.equals(length, current.getContentLength()))) {
				current.setLastCheckedAt(Instant.now());
				files.save(current);
				return;
			}
			HttpResponse<InputStream> response = request(uri, HttpResponse.BodyHandlers.ofInputStream(), "GET");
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
				run.setDownloadedFiles(run.getDownloadedFiles() + 1);
			else
				run.setChangedFiles(run.getChangedFiles() + 1);
		} catch (Exception e) {
			if (temp != null) {
				try {
					Files.deleteIfExists(temp);
				} catch (Exception ignored) {
				}
			}
			run.setFailedFiles(run.getFailedFiles() + 1);
			log(run, "File failed " + uri + ": " + e.getMessage());
		}
	}

	private <T> HttpResponse<T> request(URI uri, HttpResponse.BodyHandler<T> handler, String method) throws Exception {
		for (int attempt = 1; attempt <= maxRetries; attempt++) {
			HttpRequest request = HttpRequest.newBuilder(uri).timeout(Duration.ofSeconds(readTimeoutSeconds))
					.method(method, HttpRequest.BodyPublishers.noBody()).build();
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

	private List<URI> categoryLinks(Document page, URI base) {
		return selectedLinks(page, base, "div.descrip2 a[href]");
	}

	private List<URI> subheadLinks(Document page, URI base) {
		return selectedLinks(page, base, "div.descrip1 a[href]");
	}

	private List<URI> drawingLinks(Document page, URI base) {
		List<URI> result = selectedLinks(page, base, "a[href*='frmDrawingView.aspx']");
		return result.isEmpty()
				? selectedLinks(page, base, "a[href]").stream()
						.filter(u -> u.getPath().toLowerCase().contains("drawing")).toList()
				: result;
	}

	private List<URI> fileLinks(Document page, URI base) {
		Set<String> values = new LinkedHashSet<>();
		page.select("a[href], object[data], input[type=hidden][name=hndfilepath], input[type=hidden]#hndfilepath")
				.forEach(element -> {
					String value = element.hasAttr("href") ? element.attr("href")
							: element.hasAttr("data") ? element.attr("data") : element.attr("value");
					if (value != null && !value.isBlank())
						values.add(value.trim());
				});
		String html = page.html();
		var matcher = java.util.regex.Pattern.compile("(?i)(?:uploadedDrawing|uploaded)[^\\\"']*").matcher(html);
		while (matcher.find())
			values.add(matcher.group());
		return values.stream().map(value -> {
			try {
				return safeUri(URI.create(base.toString()).resolve(value).toString());
			} catch (Exception e) {
				return null;
			}
		}).filter(Objects::nonNull).filter(this::allowed).filter(this::isFile).distinct().toList();
	}

	private List<URI> selectedLinks(Document page, URI base, String selector) {
		return page.select(selector).stream().map(a -> a.hasAttr("href") ? a.absUrl("href") : "")
				.filter(s -> !s.isBlank()).map(this::safeUriUnchecked).filter(Objects::nonNull).filter(this::allowed)
				.filter(u -> !u.equals(base)).distinct().toList();
	}

	private List<URI> links(Document page, URI base, boolean filesOnly) {
		return page.select("a[href]").stream().map(a -> a.absUrl("href")).filter(s -> !s.isBlank())
				.map(this::safeUriUnchecked).filter(Objects::nonNull).filter(this::allowed).filter(u -> !u.equals(base))
				.filter(u -> filesOnly ? isFile(u) : !isFile(u)).distinct().toList();
	}

	private boolean isFile(URI u) {
		String p = u.getPath().toLowerCase();
		return p.endsWith(".pdf") || p.endsWith(".zip") || p.endsWith(".dwg") || p.endsWith(".doc")
				|| p.endsWith(".docx");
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

	private String label(Document page, URI uri) {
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
		run.setLastHeartbeat(Instant.now());
		runs.save(run);
	}

	private void log(RdsoCrawlerRun run, String line) {
		String old = run.getLogTail();
		run.setLogTail(((old == null ? "" : old + "\n") + Instant.now() + " " + line)
				.substring(Math.max(0, ((old == null ? "" : old + "\n") + line).length() - 20000)));
	}

	public List<RdsoCrawlerRun> recentRuns() {
		return runs.findTop50ByOrderByQueuedAtDesc();
	}

	public RdsoCrawlerRun get(Long id) {
		return runs.findById(id).orElseThrow();
	}
}
