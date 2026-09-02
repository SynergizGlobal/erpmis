package com.swr.swrbackend.service;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

@Service
public class MailAttachmentStorageService {

    @Value("${mail.attachment.storage-path}")
    private String storagePath;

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