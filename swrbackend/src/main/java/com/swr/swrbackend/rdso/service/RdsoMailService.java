package com.swr.swrbackend.rdso.service;

import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import com.swr.swrbackend.DTO.DirectSendMailRequest;
import com.swr.swrbackend.rdso.entity.RdsoFile;
import com.swr.swrbackend.service.MailService;

/**
 * Sends RDSO drawings by mail through the <b>internal PMIS mailing system</b> -
 * the same pipeline the mail module exposes via {@code MailController} /
 * {@link MailService#sendDirectMail}. This means an RDSO "send by mail" now
 * behaves like any other PMIS mail: a {@code Mail} record is created, the
 * recipient is resolved to a PMIS user and given an inbox entry, tags/category
 * are stored, and the outbound e-mail notification is fired - with the drawing
 * file carried as a normal ("LOCAL") attachment.
 *
 * <p>Nothing in {@code MailController} or {@code MailServiceImpl} is changed;
 * this class only calls the existing {@code sendDirectMail} entry point.
 */
@Service
public class RdsoMailService {

	private final MailService mailService;
	private final Path root;

	public RdsoMailService(MailService mailService,
			@Value("${rdso.crawler.storage-root:${file.upload-dir}/rdso}") String storageRoot) {
		this.mailService = mailService;
		this.root = Paths.get(storageRoot).toAbsolutePath().normalize();
	}

	/**
	 * @param file         the RDSO file (a stored drawing version) to attach
	 * @param recipient    <b>e-mail address of an existing PMIS user</b> - the
	 *                     internal system rejects an unknown address
	 * @param message      optional covering note; a default is used when blank
	 * @param senderUserId the logged-in PMIS user performing the send
	 */
	public void send(RdsoFile file, String recipient, String message, String senderUserId) {
		if (recipient == null || recipient.isBlank()) {
			throw new IllegalArgumentException("A recipient e-mail address is required");
		}
		if (senderUserId == null || senderUserId.isBlank()) {
			throw new IllegalArgumentException("A logged-in PMIS user is required to send an RDSO drawing by mail");
		}

		Path path = root.resolve(file.getStoredRelativePath()).normalize();
		if (!path.startsWith(root) || !Files.isRegularFile(path)) {
			throw new IllegalArgumentException("RDSO file is not available");
		}

		String fileName = file.getOriginalFileName();
		String body = message == null || message.isBlank()
				? "Please find the attached RDSO drawing \"" + fileName + "\"."
				: message.trim();

		DirectSendMailRequest request = DirectSendMailRequest.builder()
				.toUserIds(List.of(recipient.trim()))
				.subject("RDSO Drawing: " + fileName)
				.body(body)
				.category("RDSO Drawing")
				.build();

		MultipartFile attachment = new StoredFileMultipart(path, fileName,
				file.getContentType() == null || file.getContentType().isBlank()
						? "application/octet-stream"
						: file.getContentType());

		try {
			mailService.sendDirectMail(request, List.of(attachment), senderUserId);
		} catch (RuntimeException e) {
			throw new IllegalStateException("Unable to send the RDSO drawing by mail: " + rootReason(e), e);
		}
	}

	private static String rootReason(Throwable e) {
		Throwable c = e;
		while (c.getCause() != null && c.getCause() != c) {
			c = c.getCause();
		}
		return c.getMessage() == null ? e.toString() : c.getMessage();
	}

	/**
	 * Adapts an already-stored RDSO file on disk to the {@link MultipartFile}
	 * contract that {@link MailService#sendDirectMail} expects for an uploaded
	 * attachment. The bytes are streamed straight from disk when the mail layer
	 * reads them - nothing is buffered in memory here.
	 */
	private static final class StoredFileMultipart implements MultipartFile {
		private final Path path;
		private final String filename;
		private final String contentType;

		private StoredFileMultipart(Path path, String filename, String contentType) {
			this.path = path;
			this.filename = filename == null || filename.isBlank() ? path.getFileName().toString() : filename;
			this.contentType = contentType;
		}

		@Override
		public String getName() {
			return "files";
		}

		@Override
		public String getOriginalFilename() {
			return filename;
		}

		@Override
		public String getContentType() {
			return contentType;
		}

		@Override
		public boolean isEmpty() {
			return getSize() == 0;
		}

		@Override
		public long getSize() {
			try {
				return Files.size(path);
			} catch (IOException e) {
				return 0;
			}
		}

		@Override
		public byte[] getBytes() throws IOException {
			return Files.readAllBytes(path);
		}

		@Override
		public InputStream getInputStream() throws IOException {
			return Files.newInputStream(path);
		}

		@Override
		public void transferTo(File dest) throws IOException, IllegalStateException {
			Files.copy(path, dest.toPath(), StandardCopyOption.REPLACE_EXISTING);
		}
	}
}
