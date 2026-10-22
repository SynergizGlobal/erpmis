package com.swr.swrbackend.rdso.service;

import java.nio.file.Path;
import java.nio.file.Paths;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.StandardCopyOption;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.security.MessageDigest;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import com.swr.swrbackend.rdso.entity.RdsoFile;

@Service
public class RdsoStorageService {
	private final Path root;

	public RdsoStorageService(@Value("${rdso.crawler.storage-root:${file.upload-dir}/rdso}") String storageRoot) {
		this.root = Paths.get(storageRoot).toAbsolutePath().normalize();
	}

	public ResponseEntity<Resource> open(RdsoFile file, boolean download) {
		try {
			Path requested = root.resolve(file.getStoredRelativePath()).normalize();
			if (!requested.startsWith(root)) {
				throw new IllegalArgumentException("Invalid storage path");
			}
			Resource resource = new UrlResource(requested.toUri());
			if (!resource.exists() || !resource.isReadable()) {
				// Readable message instead of the browser's bare "page can't be found".
				String msg = "The file \"" + file.getOriginalFileName() + "\" is recorded in the RDSO library but is not "
						+ "present in this server's RDSO storage. It was most likely downloaded by a crawler running "
						+ "on another server; it will appear here once this server's crawler downloads it.";
				return ResponseEntity.status(404).contentType(MediaType.TEXT_PLAIN)
						.body(new ByteArrayResource(msg.getBytes(StandardCharsets.UTF_8)));
			}
			MediaType type = MediaType.APPLICATION_OCTET_STREAM;
			if (file.getContentType() != null) {
				try {
					type = MediaType.parseMediaType(file.getContentType());
				} catch (Exception ignored) {
				}
			}
			String disposition = (download ? "attachment" : "inline") + "; filename=\""
					+ file.getOriginalFileName().replaceAll("[\\\"\\r\\n]", "_") + "\"";
			return ResponseEntity.ok().contentType(type).header(HttpHeaders.CONTENT_DISPOSITION, disposition)
					.body(resource);
		} catch (IOException e) {
			throw new IllegalStateException("Unable to read RDSO file", e);
		}
	}

	/** Whether this file's bytes are actually present in this server's storage. */
	public boolean isStored(RdsoFile file) {
		if (file.getStoredRelativePath() == null)
			return false;
		Path p = root.resolve(file.getStoredRelativePath()).normalize();
		return p.startsWith(root) && Files.isRegularFile(p);
	}

	public StoredUpload storeUpload(Long drawingId, MultipartFile upload) {
		if (upload == null || upload.isEmpty())
			throw new IllegalArgumentException("A non-empty document file is required");
		try {
			String original = sanitize(upload.getOriginalFilename());
			Path directory = root.resolve(Paths.get("drawings", String.valueOf(drawingId))).normalize();
			if (!directory.startsWith(root))
				throw new IllegalArgumentException("Invalid storage path");
			Files.createDirectories(directory);
			Path temp = Files.createTempFile(root, "rdso-upload-", ".tmp");
			try (var in = upload.getInputStream()) {
				Files.copy(in, temp, StandardCopyOption.REPLACE_EXISTING);
			}
			String sha = sha256(temp);
			Path target = directory.resolve(sha + "-" + original).normalize();
			if (!target.startsWith(root))
				throw new IllegalArgumentException("Invalid storage path");
			Files.move(temp, target, StandardCopyOption.ATOMIC_MOVE, StandardCopyOption.REPLACE_EXISTING);
			return new StoredUpload(root.relativize(target).toString().replace('\\', '/'), original,
					upload.getContentType(), Files.size(target), sha, Instant.now());
		} catch (Exception e) {
			throw new IllegalStateException("Unable to store RDSO document", e);
		}
	}

	private String sanitize(String value) {
		String name = value == null || value.isBlank() ? "document.bin" : value;
		name = name.replaceAll("[^A-Za-z0-9._-]", "_");
		return name.length() > 200 ? name.substring(name.length() - 200) : name;
	}

	private String sha256(Path path) throws Exception {
		MessageDigest digest = MessageDigest.getInstance("SHA-256");
		try (var in = Files.newInputStream(path)) {
			byte[] buffer = new byte[8192];
			int count;
			while ((count = in.read(buffer)) >= 0)
				if (count > 0)
					digest.update(buffer, 0, count);
		}
		var result = new StringBuilder();
		for (byte value : digest.digest())
			result.append(String.format("%02x", value));
		return result.toString();
	}

	public record StoredUpload(String relativePath, String originalFileName, String contentType, long size,
			String sha256, Instant storedAt) {
	}
}
