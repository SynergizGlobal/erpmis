package com.swr.swrbackend.rdso.service;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.stream.Collectors;

import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.swr.swrbackend.rdso.dto.*;
import com.swr.swrbackend.rdso.entity.*;
import com.swr.swrbackend.rdso.repository.*;
import com.swr.swrbackend.rdso.dto.CreateRdsoDocumentRequest;
import com.swr.swrbackend.rdso.dto.CreateRdsoPostRequest;
import com.swr.swrbackend.rdso.dto.RdsoPostDto;

import jakarta.persistence.EntityNotFoundException;
import org.springframework.web.multipart.MultipartFile;
import java.util.Map;

@Service
@Transactional(readOnly = true)
public class RdsoLibraryService {
	private final RdsoCategoryRepository categories;
	private final RdsoSubheadRepository subheads;
	private final RdsoDrawingRepository drawings;
	private final RdsoFileRepository files;
	private final RdsoPostRepository posts;
	private final RdsoAuditService audit;
	private final RdsoStorageService storage;

	public RdsoLibraryService(RdsoCategoryRepository categories, RdsoSubheadRepository subheads,
			RdsoDrawingRepository drawings, RdsoFileRepository files, RdsoPostRepository posts, RdsoAuditService audit,
			RdsoStorageService storage) {
		this.categories = categories;
		this.subheads = subheads;
		this.drawings = drawings;
		this.files = files;
		this.posts = posts;
		this.audit = audit;
		this.storage = storage;
	}

	public List<RdsoCategoryDto> listCategories() {
		return categories.findAll(Sort.by("name")).stream()
				.map(c -> new RdsoCategoryDto(c.getId(), c.getName(), c.getSourceUrl())).collect(Collectors.toList());
	}

	public List<RdsoSubheadDto> listSubheads(Long categoryId) {
		return subheads.findByCategoryIdOrderByName(categoryId).stream()
				.map(s -> new RdsoSubheadDto(s.getId(), categoryId, s.getName(), s.getSourceUrl()))
				.collect(Collectors.toList());
	}

	public List<RdsoDrawingDto> listDrawings(Long subheadId) {
		Map<Long, FileAgg> agg = fileAggregates(files.currentFileAggregatesBySubhead(subheadId));
		return drawings.findBySubheadIdOrderByName(subheadId).stream().map(d -> toDrawingDto(d, agg.get(d.getId())))
				.collect(Collectors.toList());
	}

	/** Row shape: [drawingId, currentSize, currentFileId, currentCount, archivedCount, latestCurrentDownloadedAt]. */
	private record FileAgg(Long size, Long fileId, long currentCount, long archivedCount, Instant downloadedAt) {
		/**
		 * These two are independent, not either/or: a drawing whose file was
		 * just superseded by a newer revision has a current file AND an
		 * archived (older) one at the same time.
		 */
		boolean hasCurrent() {
			return currentCount > 0;
		}

		boolean hasArchived() {
			return archivedCount > 0;
		}
	}

	private Map<Long, FileAgg> fileAggregates(List<Object[]> rows) {
		return rows.stream().collect(Collectors.toMap(r -> ((Number) r[0]).longValue(),
				r -> new FileAgg(r[1] == null ? null : ((Number) r[1]).longValue(),
						r[2] == null ? null : ((Number) r[2]).longValue(),
						r[3] == null ? 0L : ((Number) r[3]).longValue(),
						r[4] == null ? 0L : ((Number) r[4]).longValue(), toInstant(r[5]))));
	}

	private static Instant toInstant(Object v) {
		if (v == null)
			return null;
		if (v instanceof Instant i)
			return i;
		if (v instanceof java.sql.Timestamp t)
			return t.toInstant();
		if (v instanceof java.util.Date d)
			return d.toInstant();
		return null;
	}

	private Map<Long, FileAgg> fileAggregatesFor(List<Long> ids) {
		Map<Long, FileAgg> out = new java.util.HashMap<>();
		for (int i = 0; i < ids.size(); i += 1000)
			out.putAll(fileAggregates(files.currentFileAggregatesByDrawingIds(ids.subList(i, Math.min(i + 1000, ids.size())))));
		return out;
	}

	private RdsoDrawingDto toDrawingDto(RdsoDrawing d, FileAgg agg) {
		var sh = d.getSubhead();
		boolean hasCurrent = agg != null && agg.hasCurrent();
		boolean hasArchived = agg != null && agg.hasArchived();
		return new RdsoDrawingDto(d.getId(), sh.getId(), sh.getName(), d.getDrawingKey(), d.getName(),
				d.getDescription(), d.getSourceUrl(), hasCurrent ? agg.size() : null,
				hasCurrent ? agg.fileId() : null, hasCurrent, hasArchived);
	}

	/**
	 * Catalog-wide search used by the library's search box. {@code q} matches
	 * drawing number / title / description; {@code categoryId} scopes to one
	 * category (with no {@code q} this returns the whole category). Capped so a
	 * broad query can't return the entire 3000+ row catalog at once.
	 */
	public List<RdsoDrawingDto> searchDrawings(String q, Long categoryId) {
		String like = q == null || q.isBlank() ? null : "%" + q.trim().toLowerCase() + "%";
		if (like == null && categoryId == null)
			return List.of();
		var rows = drawings.search(like, categoryId, PageRequest.of(0, 1000));
		var ids = rows.stream().map(RdsoDrawing::getId).collect(Collectors.toList());
		Map<Long, FileAgg> agg = ids.isEmpty() ? Map.of()
				: fileAggregates(files.currentFileAggregatesByDrawingIds(ids));
		return rows.stream().map(d -> toDrawingDto(d, agg.get(d.getId()))).collect(Collectors.toList());
	}

	/**
	 * Flat drawing list for the Revision Monitor screen - every drawing,
	 * filtered by keyword / category / status / date, paginated in the service
	 * (the catalog is only a few thousand rows), plus the catalog-wide
	 * current / archived file totals for the summary cards. {@code date}
	 * filters to drawings whose current file was downloaded on or after that
	 * day (RDSO has no real revision date).
	 */
	public RdsoDrawingPageDto drawingRegister(String q, Long categoryId, String status, LocalDate date, int page,
			int size) {
		String like = q == null || q.isBlank() ? null : "%" + q.trim().toLowerCase() + "%";
		String st = status == null || status.isBlank() ? null : status.trim();
		Instant since = date == null ? null : date.atStartOfDay(ZoneId.systemDefault()).toInstant();
		int p = Math.max(0, page);
		int sz = Math.min(500, Math.max(1, size));

		List<RdsoDrawing> all = drawings.registerMatching(like, categoryId);
		Map<Long, FileAgg> agg = all.isEmpty() ? Map.of()
				: fileAggregatesFor(all.stream().map(RdsoDrawing::getId).collect(Collectors.toList()));

		List<RdsoDrawing> matched = all.stream().filter(d -> {
			FileAgg a = agg.get(d.getId());
			// "Current" and "Archived" are independent facts, not either/or -
			// a drawing with a current file that was just superseded also has
			// an archived one, and must match both filters.
			if ("Current".equalsIgnoreCase(st) && (a == null || !a.hasCurrent()))
				return false;
			if ("Archived".equalsIgnoreCase(st) && (a == null || !a.hasArchived()))
				return false;
			if (since != null && (a == null || a.downloadedAt() == null || a.downloadedAt().isBefore(since)))
				return false;
			return true;
		}).collect(Collectors.toList());

		List<RdsoDrawingDto> items = matched.stream().skip((long) p * sz).limit(sz)
				.map(d -> toDrawingDto(d, agg.get(d.getId()))).collect(Collectors.toList());
		return new RdsoDrawingPageDto(items, matched.size(), p, sz, files.countByCurrentTrue(),
				files.countByArchivedTrue());
	}

	/** Current and archived files of a drawing, so superseded revisions stay viewable. */
	public List<RdsoFileDto> listFiles(Long drawingId) {
		return files.findByDrawingIdOrderByCurrentDescDownloadedAtDesc(drawingId).stream()
				.map(f -> new RdsoFileDto(f.getId(), drawingId, f.getOriginalFileName(), f.getContentType(),
						f.getFileSize(), f.isCurrent(), f.getDownloadedAt(), storage.isStored(f)))
				.collect(Collectors.toList());
	}

	public RdsoFile getFile(Long id) {
		return files.findById(id).orElseThrow(() -> new EntityNotFoundException("RDSO file not found"));
	}

	public void auditFileAccess(String userId, Long fileId, String action) {
		audit.record(userId, action, "file", String.valueOf(fileId), Map.of());
	}

	public List<RdsoPostDto> listPosts(Long drawingId, String type) {
		if (!drawings.existsById(drawingId))
			throw new EntityNotFoundException("RDSO drawing not found");
		var rows = type == null || type.isBlank() ? posts.findByDrawingIdOrderByCreatedAtAsc(drawingId)
				: posts.findByDrawingIdAndPostTypeOrderByCreatedAtAsc(drawingId, type);
		return rows.stream().map(p -> new RdsoPostDto(p.getId(), p.getDrawingId(), p.getUserId(), p.getParentId(),
				p.getPostType(), p.getContent(), p.getCreatedAt())).toList();
	}

	@Transactional
	public RdsoDrawingDto createDocument(CreateRdsoDocumentRequest request, String userId) {
		if (request == null || request.subheadId() == null || request.drawingKey() == null
				|| request.drawingKey().isBlank() || request.name() == null || request.name().isBlank()
				|| request.sourceUrl() == null || request.sourceUrl().isBlank())
			throw new IllegalArgumentException("subheadId, drawingKey, name and sourceUrl are required");
		if (request.fileUrl() != null && !request.fileUrl().isBlank())
			throw new IllegalArgumentException("Use the multipart document endpoint to upload a file");
		var subhead = subheads.findById(request.subheadId())
				.orElseThrow(() -> new EntityNotFoundException("RDSO subhead not found"));
		if (drawings.findByDrawingKey(request.drawingKey().trim()).isPresent())
			throw new IllegalArgumentException("Drawing key already exists");
		if (drawings.findBySourceUrl(request.sourceUrl().trim()).isPresent())
			throw new IllegalArgumentException("Drawing source URL already exists");
		var drawing = new RdsoDrawing();
		drawing.setSubhead(subhead);
		drawing.setDrawingKey(request.drawingKey().trim());
		drawing.setName(request.name().trim());
		drawing.setDescription(request.description());
		drawing.setSourceUrl(request.sourceUrl().trim());
		drawing.setLastCheckedAt(Instant.now());
		drawing = drawings.save(drawing);
		audit.record(userId, "document_create", "drawing", String.valueOf(drawing.getId()),
				Map.of("drawingKey", drawing.getDrawingKey()));
		return new RdsoDrawingDto(drawing.getId(), subhead.getId(), subhead.getName(), drawing.getDrawingKey(),
				drawing.getName(), drawing.getDescription(), drawing.getSourceUrl(), null, null, false, false);
	}

	@Transactional
	public RdsoDrawingDto createDocument(CreateRdsoDocumentRequest request, MultipartFile upload, String userId) {
		if (upload == null || upload.isEmpty())
			return createDocument(request, userId);
		if (request != null && request.fileUrl() != null && !request.fileUrl().isBlank())
			throw new IllegalArgumentException("Use an uploaded file or fileUrl, not both");
		var result = createDocument(request, userId);
		var drawing = drawings.findById(result.id()).orElseThrow();
		var stored = storage.storeUpload(drawing.getId(), upload);
		var file = new RdsoFile();
		file.setDrawing(drawing);
		file.setSourceUrl(request.sourceUrl());
		file.setOriginalFileName(stored.originalFileName());
		file.setStoredRelativePath(stored.relativePath());
		file.setContentType(stored.contentType() == null ? "application/octet-stream" : stored.contentType());
		file.setFileSize(stored.size());
		file.setContentLength(stored.size());
		file.setSha256(stored.sha256());
		file.setCurrent(true);
		file.setArchived(false);
		file.setDownloadedAt(stored.storedAt());
		file.setLastCheckedAt(stored.storedAt());
		file = files.save(file);
		return new RdsoDrawingDto(result.id(), result.subheadId(), result.subheadName(), result.drawingKey(),
				result.name(), result.description(), result.sourceUrl(), stored.size(), file.getId(), true, false);
	}

	@Transactional
	public RdsoPostDto createPost(CreateRdsoPostRequest request, String userId) {
		if (request == null || request.drawingId() == null || request.postType() == null || request.content() == null
				|| request.content().isBlank())
			throw new IllegalArgumentException("drawingId, postType and content are required");
		if (request.content().trim().length() > 10000)
			throw new IllegalArgumentException("Post content cannot exceed 10000 characters");
		if (userId == null || userId.isBlank())
			throw new IllegalArgumentException("Authenticated PMIS user is required");
		if (!"comment".equalsIgnoreCase(request.postType()) && !"feedback".equalsIgnoreCase(request.postType()))
			throw new IllegalArgumentException("postType must be comment or feedback");
		if (!drawings.existsById(request.drawingId()))
			throw new EntityNotFoundException("RDSO drawing not found");
		if (request.parentId() != null) {
			var parent = posts.findById(request.parentId())
					.orElseThrow(() -> new EntityNotFoundException("Parent post not found"));
			if (!parent.getDrawingId().equals(request.drawingId()))
				throw new IllegalArgumentException("Reply belongs to another drawing");
		}
		var post = new RdsoPost(null, request.drawingId(), userId, request.parentId(), request.postType().toLowerCase(),
				request.content().trim(), Instant.now());
		post = posts.save(post);
		audit.record(userId, "post_create", "drawing", String.valueOf(post.getDrawingId()),
				Map.of("postType", post.getPostType()));
		return new RdsoPostDto(post.getId(), post.getDrawingId(), post.getUserId(), post.getParentId(),
				post.getPostType(), post.getContent(), post.getCreatedAt());
	}
}
