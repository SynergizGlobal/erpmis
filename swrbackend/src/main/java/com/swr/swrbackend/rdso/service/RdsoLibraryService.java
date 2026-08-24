package com.swr.swrbackend.rdso.service;

import java.time.Instant;
import java.util.List;
import java.util.stream.Collectors;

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
		return drawings
				.findBySubheadIdOrderByName(subheadId).stream().map(d -> new RdsoDrawingDto(d.getId(), subheadId,
						d.getDrawingKey(), d.getName(), d.getDescription(), d.getSourceUrl()))
				.collect(Collectors.toList());
	}

	public List<RdsoFileDto> listCurrentFiles(Long drawingId) {
		return files.findByDrawingIdAndCurrentTrueOrderByOriginalFileName(drawingId).stream()
				.map(f -> new RdsoFileDto(f.getId(), drawingId, f.getOriginalFileName(), f.getContentType(),
						f.getFileSize(), f.isCurrent()))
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
		return new RdsoDrawingDto(drawing.getId(), subhead.getId(), drawing.getDrawingKey(), drawing.getName(),
				drawing.getDescription(), drawing.getSourceUrl());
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
		files.save(file);
		return result;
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
