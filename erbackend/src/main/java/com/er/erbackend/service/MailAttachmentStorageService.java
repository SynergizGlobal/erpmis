package com.er.erbackend.service;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.nio.file.StandardOpenOption;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Locale;
import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

@Service
public class MailAttachmentStorageService {

    @Value("${mail.attachment.storage-path}")
    private String storagePath;

    private static final DateTimeFormatter DATE_FORMAT =
        DateTimeFormatter.ISO_LOCAL_DATE;

    private static final Logger log =
        LoggerFactory.getLogger(MailAttachmentStorageService.class);

    /**
     * Saves a mail attachment to the dedicated
     * mail attachment storage location.
     *
     * @return relative/absolute saved file path
     */
    public String save(MultipartFile file) {

        if (file == null || file.isEmpty()) {
            throw new RuntimeException("Attachment file is empty");
        }

        try {

            // Create storage directory if it doesn't exist
            Path uploadDirectory =
                    Paths.get(storagePath);

            if (!Files.exists(uploadDirectory)) {
                Files.createDirectories(uploadDirectory);
            }

            // Original filename
            String originalFileName =
                    file.getOriginalFilename();

            if (originalFileName == null ||
                    originalFileName.trim().isEmpty()) {

                originalFileName = "attachment";
            }

            // Remove unsafe characters
            originalFileName =
                    Paths.get(originalFileName)
                            .getFileName()
                            .toString();

            // Generate unique filename
            String uniqueFileName =
                    UUID.randomUUID()
                            + "_"
                            + originalFileName;

            Path destination =
                    uploadDirectory.resolve(uniqueFileName);

            // Save file
            Files.copy(
                    file.getInputStream(),
                    destination,
                    StandardCopyOption.REPLACE_EXISTING
            );

            return destination.toString();

        } catch (IOException e) {

            throw new RuntimeException(
                    "Failed to save mail attachment",
                    e
            );
        }
    }

    public String save(
            MultipartFile file,
            String direction,
            Long mailId,
            LocalDateTime mailDate) {

        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("Attachment file is empty");
        }

        if (mailId == null) {
            throw new IllegalArgumentException("Mail ID is required");
        }

        String folderType = direction == null
                ? ""
                : direction.trim().toLowerCase(java.util.Locale.ROOT);

        if (!"incoming".equals(folderType)
                && !"outgoing".equals(folderType)) {
            throw new IllegalArgumentException(
                    "Direction must be incoming or outgoing");
        }

        LocalDateTime date = mailDate != null
                ? mailDate
                : LocalDateTime.now();

        String folderName = mailId + "_"
                + date.toLocalDate().format(DATE_FORMAT);

        Path root = Paths.get(storagePath).toAbsolutePath().normalize();
        Path directory = root.resolve(folderType).resolve(folderName).normalize();

        if (!directory.startsWith(root)) {
            throw new IllegalArgumentException("Invalid attachment directory");
        }

        try {

            log.info("Attachment storage root: {}", root);
            log.info("Attachment direction: {}", folderType);
            log.info("Attachment directory: {}", directory);
            log.info("Attachment size: {}", file.getSize());

            Files.createDirectories(directory);

            log.info(
                "Attachment directory created/existing: {}",
                Files.isDirectory(directory)
            );  

            String originalName = file.getOriginalFilename();

            if (originalName == null || originalName.trim().isEmpty()) {
                originalName = "attachment";
            }

            originalName = originalName.replace("\\", "/");
            originalName = originalName.substring(
                    originalName.lastIndexOf('/') + 1);
            originalName = originalName
                    .replaceAll("[\\r\\n\\p{Cntrl}]", "_")
                    .trim();

            if (originalName.isEmpty()
                    || ".".equals(originalName)
                    || "..".equals(originalName)) {
                originalName = "attachment";
            }

            String storedName = java.util.UUID.randomUUID()
                    + "_" + originalName;

            Path destination = directory.resolve(storedName).normalize();

            if (!destination.startsWith(directory)) {
                throw new IllegalArgumentException("Invalid attachment path");
            }

            try (InputStream inputStream = file.getInputStream()) {
                Files.copy(
                        inputStream,
                        destination);
            }

            return destination.toAbsolutePath().toString();

        } catch (IOException e) {
            throw new RuntimeException("Failed to save mail attachment", e);
        }
    }

    
    public String copyToIncoming(
            String sourceFilePath,
            Long mailId,
            LocalDateTime mailDate) {

        if (sourceFilePath == null || sourceFilePath.isBlank()) {
            throw new IllegalArgumentException("Source file path is required");
        }

        if (mailId == null) {
            throw new IllegalArgumentException("Mail ID is required");
        }

        Path root = Paths.get(storagePath).toAbsolutePath().normalize();
        Path source = Paths.get(sourceFilePath).toAbsolutePath().normalize();

        if (!Files.isRegularFile(source)) {
            throw new IllegalArgumentException(
                    "Outgoing attachment does not exist: " + source);
        }

        LocalDateTime date = mailDate != null
                ? mailDate
                : LocalDateTime.now();

        Path incomingRoot = root.resolve("incoming").normalize();

        Path incomingDirectory = incomingRoot.resolve(
                mailId + "_" + date.toLocalDate().format(DATE_FORMAT)
        ).normalize();

        if (!incomingDirectory.startsWith(incomingRoot)) {
            throw new IllegalArgumentException("Invalid incoming directory");
        }

        try {
            Files.createDirectories(incomingDirectory);

            Path destination = incomingDirectory
                    .resolve(source.getFileName())
                    .normalize();

            if (!destination.startsWith(incomingDirectory)) {
                throw new IllegalArgumentException("Invalid destination path");
            }

            // Idempotent: don't create another copy on retry.
            if (!Files.exists(destination)) {
                Files.copy(source, destination);
            }

            String result = destination.toAbsolutePath().toString();

            // Log the actual physical paths for troubleshooting.
            System.out.println("Outgoing source: " + source);
            System.out.println("Incoming destination: " + result);
            System.out.println("Incoming file exists: " + Files.exists(destination));

            return result;

        } catch (IOException e) {
            throw new RuntimeException(
                    "Failed to copy attachment into incoming storage", e);
        }
    }



    /**
     * Delete mail attachment from storage.
     */
    public void delete(String filePath) {

        if (filePath == null ||
                filePath.trim().isEmpty()) {

            return;
        }

        try {

            Path path =
                    Paths.get(filePath);

            Files.deleteIfExists(path);

        } catch (IOException e) {

            throw new RuntimeException(
                    "Failed to delete mail attachment",
                    e
            );
        }
    }
}