package com.er.erbackend.service;

import java.io.IOException;
import java.io.InputStream;
import java.net.MalformedURLException;
import java.nio.file.attribute.BasicFileAttributes;
import java.nio.file.AtomicMoveNotSupportedException;
import java.nio.file.FileSystems;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Objects;
import java.util.ArrayList;
import java.util.Set;
import java.util.stream.Stream;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.Map;

import org.springframework.core.env.Environment;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import com.er.erbackend.entity.DocumentRepository;
import com.er.erbackend.repo.DocumentRepositoryRepository;

import com.er.erbackend.entity.MailAttachment;
import com.er.erbackend.repo.MailAttachmentRepository;

@Service
public class DocumentRepositoryService {

    private final DocumentRepositoryRepository repository;

    private final MailAttachmentRepository mailAttachmentRepository;

    private final Path repositoryRoot;
    private final Path mailAttachmentRoot;



        public DocumentRepositoryService(
                DocumentRepositoryRepository repository,
                MailAttachmentRepository mailAttachmentRepository,
                Environment environment) {

                this.repository = repository;
                this.mailAttachmentRepository = mailAttachmentRepository;

            String uploadDir = environment.getProperty(
                    "file.upload-dir", "uploads");

            this.repositoryRoot = Paths.get(uploadDir)
                    .toAbsolutePath()
                    .normalize()
                    .resolve("Repository")
                    .normalize();

            String mailPath = environment.getProperty(
                    "mail.attachment.storage-path",
                    Paths.get(System.getProperty("user.home"),
                            "git", "erpmis", "mail-attachments").toString());

            this.mailAttachmentRoot = Paths.get(mailPath)
                    .toAbsolutePath()
                    .normalize();

            try {
                Files.createDirectories(this.repositoryRoot);

            } catch (IOException e) {
                throw new RuntimeException(
                        "Unable to create repository storage directory", e);
            }
        }


        public List<DocumentRepository> getRootItems(String userId) {
            requireUser(userId);

            return repository
                .findByOwnerUserIdAndParentIdIsNullOrderByIsFolderDescDocumentNameAsc(
                    userId
                );
        }

        public List<DocumentRepository> getFolderItems(
                Long folderId,
                String userId) {

            DocumentRepository folder = getOwnedItem(folderId, userId);

            if (!Boolean.TRUE.equals(folder.getIsFolder())) {
                throw new IllegalArgumentException(
                    "Selected item is not a folder"
                );
            }

            return repository
                .findByOwnerUserIdAndParentIdOrderByIsFolderDescDocumentNameAsc(
                    userId,
                    folderId
                );
        }

        private void requireUser(String userId) {
            if (userId == null || userId.isBlank()) {
                throw new SecurityException("User session expired");
            }
        }

        private DocumentRepository getOwnedItem(
                Long itemId,
                String userId) {

            requireUser(userId);

            return repository.findByIdAndOwnerUserId(itemId, userId)
                .orElseThrow(() -> new SecurityException(
                    "Item not found or access denied"
                ));
        }

        @Transactional
        public void syncMailAttachmentsToRepository() {
            if (!Files.isDirectory(mailAttachmentRoot)) {
                System.out.println(
                        "Mail attachment directory not found: " + mailAttachmentRoot);
                return;
            }

            try (Stream<Path> entries = Files.list(mailAttachmentRoot)) {
                entries.filter(path -> !Files.isSymbolicLink(path))
                        .filter(path ->
                                Files.isDirectory(path)
                                        || Files.isRegularFile(path))
                        .forEach(path -> syncMailEntry(path, null));
            } catch (IOException e) {
                throw new RuntimeException(
                        "Unable to synchronize mail attachments with repository", e);
            }
        }

        private DocumentRepository syncMailEntry(Path path, Long parentId) {
            String name = path.getFileName().toString();

            DocumentRepository item = parentId == null
                    ? repository.findByParentIdIsNullAndDocumentName(name)
                    : repository.findByParentIdAndDocumentName(parentId, name);

            boolean isDirectory = Files.isDirectory(path);

            if (item == null) {
                item = new DocumentRepository();
                item.setDocumentName(name);
                item.setParentId(parentId);
                item.setCategory("Repository");
                item.setCreatedAt(LocalDateTime.now());
            }

            item.setFilePath(path.toAbsolutePath().normalize().toString());
            item.setIsFolder(isDirectory);
            item.setFileName(isDirectory ? null : name);

            if (isDirectory) {
                item.setFileSize(null);
                item.setMimeType(null);
            } else {
                try {
                    item.setFileSize(Files.size(path));
                    item.setMimeType(Files.probeContentType(path));
                } catch (IOException e) {
                    throw new RuntimeException(
                            "Unable to read attachment: " + path, e);
                }
            }

            item.setUpdatedAt(LocalDateTime.now());
            DocumentRepository savedItem = repository.save(item);

            if (isDirectory) {
                try (Stream<Path> children = Files.list(path)) {
                    children.filter(child -> !Files.isSymbolicLink(child))
                            .filter(child ->
                                    Files.isDirectory(child)
                                            || Files.isRegularFile(child))
                            .forEach(child ->
                                    syncMailEntry(child, savedItem.getId()));
                } catch (IOException e) {
                    throw new RuntimeException(
                            "Unable to synchronize folder: " + path, e);
                }
            }

            return savedItem;
        }


        // @Transactional
        // public int synchronizeMailAttachments() {
        //     int[] registered = {0};

        //     for (String direction : List.of("incoming", "outgoing")) {
        //         Path directionRoot = mailAttachmentRoot.resolve(direction)
        //                 .normalize();

        //         if (!Files.isDirectory(directionRoot)) {
        //             continue;
        //         }

        //         DocumentRepository directionFolder =
        //                 findOrCreateMailFolder(direction, null, directionRoot);

        //         try (Stream<Path> paths = Files.walk(directionRoot)) {
        //             paths.filter(path -> !path.equals(directionRoot))
        //                     .filter(path -> Files.isDirectory(path)
        //                             || Files.isRegularFile(path))
        //                     .forEach(path -> {
        //                         Path parentPath = path.getParent();

        //                         DocumentRepository parent =
        //                                 findOrCreateMailFolder(
        //                                         parentPath.getFileName().toString(),
        //                                         null,
        //                                         parentPath);

        //                         // Register files in their existing mail/date folder.
        //                         DocumentRepository item = findByAbsolutePath(
        //                                 path.toAbsolutePath().normalize().toString());

        //                         if (item == null) {
        //                             item = new DocumentRepository();
        //                             item.setDocumentName(path.getFileName().toString());
        //                             item.setParentId(parent.getId());
        //                             item.setCategory("Mail Attachments");
        //                             item.setFilePath(
        //                                     path.toAbsolutePath().normalize().toString());
        //                             item.setIsFolder(Files.isDirectory(path));

        //                             if (Files.isRegularFile(path)) {
        //                                 item.setFileName(path.getFileName().toString());
        //                                 try {
        //                                     item.setFileSize(Files.size(path));
        //                                     item.setMimeType(Files.probeContentType(path));
        //                                 } catch (IOException e) {
        //                                     throw new RuntimeException(e);
        //                                 }
        //                             }

        //                             item.setCreatedAt(LocalDateTime.now());
        //                             item.setUpdatedAt(LocalDateTime.now());
        //                             repository.save(item);
        //                             registered[0]++;
        //                         }
        //                     });
        //         } catch (IOException e) {
        //             throw new RuntimeException(
        //                     "Unable to synchronize mail attachments from " + directionRoot,
        //                     e);
        //         }
        //     }

        //     return registered[0];
        // }

    // private DocumentRepository findByAbsolutePath(String absolutePath) {
    //     if (absolutePath == null || absolutePath.isBlank()) {
    //         return null;
    //     }

    //     Path targetPath = Paths.get(absolutePath)
    //             .toAbsolutePath()
    //             .normalize();

    //     return repository.findAll().stream()
    //             .filter(item -> item.getFilePath() != null)
    //             .filter(item -> {
    //                 try {
    //                     Path storedPath = Paths.get(item.getFilePath())
    //                             .toAbsolutePath()
    //                             .normalize();

    //                     return storedPath.equals(targetPath);
    //                 } catch (RuntimeException ex) {
    //                     return false;
    //                 }
    //             })
    //             .findFirst()
    //             .orElse(null);
    // }

    // private DocumentRepository findOrCreateMailFolder(
    //         String folderName,
    //         Long parentId,
    //         Path folderPath) {

    //     Path normalizedPath = folderPath.toAbsolutePath().normalize();

    //     DocumentRepository existing =
    //             findByAbsolutePath(normalizedPath.toString());

    //     if (existing != null) {
    //         return existing;
    //     }

    //     DocumentRepository folder = new DocumentRepository();

    //     folder.setDocumentName(folderName);
    //     folder.setFileName(null);
    //     folder.setFilePath(normalizedPath.toString());
    //     folder.setCategory("Mail Attachments");
    //     folder.setParentId(parentId);
    //     folder.setIsFolder(true);
    //     folder.setFileSize(null);
    //     folder.setMimeType(null);
    //     folder.setCreatedAt(LocalDateTime.now());
    //     folder.setUpdatedAt(LocalDateTime.now());

    //     return repository.save(folder);
    // }


    // private DocumentRepository syncMailEntry(Path path, Long parentId) {
    //     String name = path.getFileName().toString();

    //     DocumentRepository item;

    //     if (parentId == null) {
    //         item = repository.findByParentIdIsNullAndDocumentName(name);
    //     } else {
    //         item = repository.findByParentIdAndDocumentName(parentId, name);
    //     }

    //     boolean isDirectory = Files.isDirectory(path);

    //     if (item == null) {
    //         item = new DocumentRepository();
    //         item.setDocumentName(name);
    //         item.setParentId(parentId);
    //         item.setCategory("Repository");
    //         item.setCreatedAt(LocalDateTime.now());
    //     }

    //     // Store the actual absolute path for mail attachment entries.
    //     item.setFilePath(path.toAbsolutePath().normalize().toString());
    //     item.setIsFolder(isDirectory);
    //     item.setFileName(isDirectory ? null : name);

    //     if (isDirectory) {
    //         item.setFileSize(null);
    //         item.setMimeType(null);
    //     } else {
    //         try {
    //             item.setFileSize(Files.size(path));
    //             item.setMimeType(Files.probeContentType(path));
    //         } catch (IOException e) {
    //             throw new RuntimeException(
    //                     "Unable to read mail attachment metadata: " + path, e);
    //         }
    //     }

    //     item.setUpdatedAt(LocalDateTime.now());
    //     item = repository.save(item);

    //     if (isDirectory) {
    //         Long savedFolderId = item.getId();

    //         try (Stream<Path> children = Files.list(path)) {
    //             children.filter(child -> !Files.isSymbolicLink(child))
    //                     .filter(child ->
    //                             Files.isDirectory(child)
    //                                     || Files.isRegularFile(child))
    //                     .forEach(child ->
    //                             syncMailEntry(child, savedFolderId));
    //         } catch (IOException e) {
    //             throw new RuntimeException(
    //                     "Unable to synchronize mail attachment folder: " + path,
    //                     e);
    //         }
    //     }

    //     return item;
    // }

    @Transactional
    public DocumentRepository createFolder(
            String folderName,
            Long parentId,
            String userId) {

        requireUser(userId);

        String cleanName = sanitizeName(folderName);
        validateName(cleanName);

        if (parentId != null) {
            DocumentRepository parent = getOwnedItem(parentId, userId);

            if (!Boolean.TRUE.equals(parent.getIsFolder())) {
                throw new IllegalArgumentException(
                    "Parent item is not a folder"
                );
            }

            if (repository.existsByOwnerUserIdAndParentIdAndDocumentName(
                    userId, parentId, cleanName)) {
                throw new IllegalArgumentException(
                    "An item with this name already exists"
                );
            }
        } else if (repository
                .existsByOwnerUserIdAndParentIdIsNullAndDocumentName(
                    userId, cleanName)) {
            throw new IllegalArgumentException(
                "An item with this name already exists"
            );
        }

        Path folderPath = resolveChildPath(parentId, cleanName, userId);

        try {
            Files.createDirectories(folderPath);
        } catch (IOException e) {
            throw new RuntimeException("Unable to create folder", e);
        }

        DocumentRepository folder = new DocumentRepository();
        folder.setDocumentName(cleanName);
        folder.setFileName(null);
        folder.setFilePath(getRelativePath(folderPath));
        folder.setCategory("Repository");
        folder.setParentId(parentId);
        folder.setOwnerUserId(userId);
        folder.setIsFolder(true);
        folder.setFileSize(null);
        folder.setMimeType(null);

        LocalDateTime now = LocalDateTime.now();
        folder.setCreatedAt(now);
        folder.setUpdatedAt(now);

        return repository.save(folder);
    }



    @Transactional
    public DocumentRepository uploadFile(
            MultipartFile file,
            Long parentId,
            String userId) {

        requireUser(userId);

        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("Please select a file");
        }

        if (parentId != null) {
            DocumentRepository parent = getOwnedItem(parentId, userId);

            if (!Boolean.TRUE.equals(parent.getIsFolder())) {
                throw new IllegalArgumentException(
                        "Upload location is not a folder");
            }
        }

        String originalName = Objects.requireNonNull(
                file.getOriginalFilename(),
                "File name is required");

        String cleanName = sanitizeName(
                Paths.get(originalName).getFileName().toString());

        validateName(cleanName);

        // Check duplicates only for this user and this parent folder.
        boolean duplicate;

        if (parentId == null) {
            duplicate = repository
                    .existsByOwnerUserIdAndParentIdIsNullAndDocumentName(
                            userId, cleanName);
        } else {
            duplicate = repository
                    .existsByOwnerUserIdAndParentIdAndDocumentName(
                            userId, parentId, cleanName);
        }

        if (duplicate) {
            throw new IllegalArgumentException(
                    "This file already exists in your folder");
        }

        // Each user has a separate physical storage location.
        Path target = resolveChildPath(
                parentId,
                cleanName,
                userId
        );

        if (Files.exists(target)) {
            throw new IllegalArgumentException(
                    "This file already exists in your folder");
        }

        try {
            Files.createDirectories(target.getParent());

            try (InputStream inputStream = file.getInputStream()) {
                Files.copy(inputStream, target);
            }

        } catch (IOException e) {
            throw new RuntimeException(
                    "Unable to store repository file", e);
        }

        DocumentRepository document = new DocumentRepository();

        document.setDocumentName(cleanName);
        document.setFileName(cleanName);
        document.setFilePath(getRelativePath(target));
        document.setCategory("Repository");
        document.setParentId(parentId);

        // Associate the document with the logged-in user.
        document.setOwnerUserId(userId);

        document.setIsFolder(false);
        document.setFileSize(file.getSize());
        document.setMimeType(file.getContentType());

        LocalDateTime now = LocalDateTime.now();

        document.setCreatedAt(now);
        document.setUpdatedAt(now);

        try {
            return repository.save(document);

        } catch (RuntimeException e) {
            try {
                Files.deleteIfExists(target);
            } catch (IOException ignored) {
                // Keep the original database exception.
            }

            throw e;
        }
    }

    public Resource loadFile(Long id) {
        DocumentRepository document = getRequiredItem(id);
        if (Boolean.TRUE.equals(document.getIsFolder())) {
            throw new IllegalArgumentException(
                    "Folders cannot be downloaded as files"
            );
        }
        Path filePath = resolveStoredPath(document.getFilePath());
        if (!Files.exists(filePath) || !Files.isRegularFile(filePath)) {
            throw new IllegalArgumentException(
                    "File does not exist in repository"
            );
        }
        try {
            Resource resource = new UrlResource(filePath.toUri());
            if (!resource.exists() || !resource.isReadable()) {
                throw new IllegalArgumentException(
                        "File cannot be read"
                );
            }
            return resource;
        } catch (MalformedURLException e) {
            throw new RuntimeException(
                    "Invalid repository file path",
                    e
            );
        }
    }

    @Transactional
    public DocumentRepository rename(Long id, String newName) {
        DocumentRepository item = getRequiredItem(id);
        String cleanName = sanitizeName(newName);
        validateName(cleanName);
        Long parentId = item.getParentId();
        if (parentId == null) {
            DocumentRepository existing = repository.findByParentIdIsNullAndDocumentName(cleanName);
            if (existing != null && !existing.getId().equals(id)) {
                throw new IllegalArgumentException(
                        "A file/folder with this name already exists"
                );
            }
        } else {
            DocumentRepository existing = repository.findByParentIdAndDocumentName(parentId, cleanName);
            if (existing != null && !existing.getId().equals(id)) {
                throw new IllegalArgumentException(
                        "A file/folder with this name already exists"
                );
            }
        }
        Path oldPath = resolveStoredPath(item.getFilePath());
        Path parentPath = oldPath.getParent();
        if (parentPath == null) {
            throw new IllegalArgumentException(
                    "Invalid repository path"
            );
        }
        Path newPath = parentPath.resolve(cleanName).normalize();
        ensureInsideRepository(newPath);
        try {
            Files.move(oldPath, newPath, StandardCopyOption.ATOMIC_MOVE);
        } catch (AtomicMoveNotSupportedException e) {
            try {
                Files.move(oldPath, newPath);
            } catch (IOException ex) {
                throw new RuntimeException(
                        "Unable to rename repository item",
                        ex
                );
            }
        } catch (IOException e) {
            throw new RuntimeException(
                    "Unable to rename repository item",
                    e
            );
        }
        item.setDocumentName(cleanName);
        if (!Boolean.TRUE.equals(item.getIsFolder())) {
            item.setFileName(cleanName);
        }

        item.setFilePath(getRelativePath(newPath));
        item.setUpdatedAt(LocalDateTime.now());
        return repository.save(item);
    }

    @Transactional
    public DocumentRepository move(Long id, Long newParentId) {
        DocumentRepository item = getRequiredItem(id);
        if (Objects.equals(id, newParentId)) {
            throw new IllegalArgumentException(
                    "An item cannot be moved into itself"
            );
        }
        if (newParentId != null) {
            DocumentRepository newParent = getRequiredItem(newParentId);
            if (!Boolean.TRUE.equals(
                    newParent.getIsFolder())) {
                throw new IllegalArgumentException(
                        "Destination is not a folder"
                );
            }
            if (Boolean.TRUE.equals(item.getIsFolder())) {
                Long currentParent = newParentId;
                while (currentParent != null) {
                    if (Objects.equals(currentParent, id)) {
                        throw new IllegalArgumentException(
                                "A folder cannot be moved inside itself"
                        );
                    }
                    DocumentRepository parent = repository.findById(currentParent).orElse(null);
                    if (parent == null) {
                        break;
                    }
                    currentParent = parent.getParentId();
                }
            }
        }

        if (newParentId == null) {
            DocumentRepository existing = repository.findByParentIdIsNullAndDocumentName(item.getDocumentName());
            if (existing != null && !existing.getId().equals(id)) {
                throw new IllegalArgumentException(
                        "An item with this name already exists in destination"
                );
            }
        } else {
            DocumentRepository existing = repository.findByParentIdAndDocumentName(newParentId, item.getDocumentName());
            if (existing != null && !existing.getId().equals(id)) {
                throw new IllegalArgumentException(
                        "An item with this name already exists in destination"
                );
            }
        }
        Path oldPath = resolveStoredPath(item.getFilePath());
        Path newPath = resolveChildPath(newParentId, item.getDocumentName(), item.getOwnerUserId());
        try {
            Files.createDirectories(newPath.getParent());
            Files.move(oldPath, newPath);
        } catch (IOException e) {
            throw new RuntimeException(
                    "Unable to move repository item",
                    e
            );
        }
        item.setParentId(newParentId);
        item.setFilePath(getRelativePath(newPath));
        item.setUpdatedAt(LocalDateTime.now());

        return repository.save(item);
    }

    @Transactional
    public void delete(Long id) {
        DocumentRepository item = getRequiredItem(id);
        if (Boolean.TRUE.equals(item.getIsFolder())) {
            List<DocumentRepository> children = repository.findByParentId(id);
            if (!children.isEmpty()) {
                throw new IllegalArgumentException(
                        "Folder is not empty. Delete or move its contents first."
                );
            }
        }
        Path path = resolveStoredPath(item.getFilePath());
        try {
            Files.deleteIfExists(path);
        } catch (IOException e) {
            throw new RuntimeException(
                    "Unable to delete physical repository item",
                    e
            );
        }
        repository.delete(item);
    }

    public DocumentRepository getRequiredItem(Long id) {
        if (id == null) {
            throw new IllegalArgumentException(
                    "Repository item ID is required"
            );
        }

        return repository.findById(id).orElseThrow(() ->
                        new IllegalArgumentException(
                                "Repository item not found: " + id
                        )
                );
    }

    private Path resolveChildPath(
            Long parentId,
            String childName,
            String userId) {

        requireUser(userId);

        Path parentPath;

        if (parentId == null) {
            parentPath = getUserRepositoryRoot(userId);

        } else {
            DocumentRepository parent = getOwnedItem(parentId, userId);

            if (!Boolean.TRUE.equals(parent.getIsFolder())) {
                throw new IllegalArgumentException(
                        "Parent is not a folder");
            }

            parentPath = resolveStoredPath(parent.getFilePath());
        }

        Path result = parentPath.resolve(childName).normalize();

        if (!result.startsWith(getUserRepositoryRoot(userId))) {
            throw new SecurityException("Invalid repository path");
        }

        return result;
    }

    private Path resolveStoredPath(String storedPath) {
        if (storedPath == null || storedPath.isBlank()) {
            throw new IllegalArgumentException(
                    "Repository path is empty"
            );
        }

        Path supplied = Paths.get(storedPath);
        Path resolved = supplied.isAbsolute()
            ? supplied.normalize()
            : repositoryRoot.resolve(
                    storedPath.replace("\\", "/")).normalize();

    ensureInsideRepository(resolved);
    return resolved;
    }

        private void ensureInsideRepository(Path path) {
            Path normalizedPath = path.toAbsolutePath().normalize();

            Path normalizedRepositoryRoot =
                    repositoryRoot.toAbsolutePath().normalize();

            Path normalizedMailRoot =
                    mailAttachmentRoot.toAbsolutePath().normalize();

            if (!normalizedPath.startsWith(normalizedRepositoryRoot)
                    && !normalizedPath.startsWith(normalizedMailRoot)) {
                throw new SecurityException("Invalid repository path");
            }
        }

        private String getRelativePath(Path path) {
            Path normalized = path.toAbsolutePath().normalize();
            Path normalizedMailRoot = mailAttachmentRoot
                    .toAbsolutePath()
                    .normalize();

            // Preserve absolute paths for files stored in mail attachments.
            if (normalized.startsWith(normalizedMailRoot)) {
                return normalized.toString();
            }

            // Repository files must remain inside the repository root.
            ensureInsideRepository(normalized);

            return repositoryRoot.relativize(normalized)
                    .toString()
                    .replace(
                            FileSystems.getDefault().getSeparator(),
                            "/"
                    );
        }


    private String sanitizeName(String name) {
        if (name == null) {
            return "";
        }
        return name.trim().replaceAll(
                        "[\\\\/:*?\"<>|]",
                        "_"
                );
    }
    private void validateName(String name) {
        if (name == null || name.isBlank()) {
            throw new IllegalArgumentException(
                    "Name is required"
            );
        }
        if (name.equals(".") || name.equals("..")) {
            throw new IllegalArgumentException(
                    "Invalid name"
            );
        }
        if (name.length() > 500) {
            throw new IllegalArgumentException(
                    "Name cannot exceed 500 characters"
            );
        }
    }


    public List<Map<String, Object>> getUserMailAttachments(
            String userId, String direction) {

        List<Object[]> rows;

        if ("incoming".equalsIgnoreCase(direction)) {
            rows = mailAttachmentRepository
                    .findIncomingAttachmentsWithReference(userId);
        } else if ("outgoing".equalsIgnoreCase(direction)) {
            rows = mailAttachmentRepository
                    .findOutgoingAttachmentsWithReference(userId);
        } else {
            throw new IllegalArgumentException(
                    "Invalid attachment direction: " + direction);
        }

        return rows.stream().map(row -> {
            MailAttachment attachment = (MailAttachment) row[0];
            String referenceId = (String) row[1];

            Map<String, Object> item = new HashMap<>();
            item.put("id", attachment.getId());
            item.put("mailId", attachment.getMailId());
            item.put("referenceId", referenceId);
            item.put("fileName", attachment.getFileName());
            item.put("fileType", attachment.getFileType());
            item.put("fileExtension", attachment.getFileExtension());
            item.put("fileSize", attachment.getFileSize());
            item.put("createdAt", attachment.getCreatedAt());

            return item;
        }).toList();
    }

    private Path getUserRepositoryRoot(String userId) {
        requireUser(userId);

        String safeUserId = sanitizeName(userId);

        Path userRoot = repositoryRoot.resolve(safeUserId).normalize();

        if (!userRoot.startsWith(repositoryRoot)) {
            throw new SecurityException("Invalid user repository path");
        }

        return userRoot;
    }

}