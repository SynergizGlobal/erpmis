package com.swr.swrbackend.service;

import java.io.IOException;
import java.io.InputStream;
import java.net.MalformedURLException;
import java.nio.file.AtomicMoveNotSupportedException;
import java.nio.file.FileSystems;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Objects;

import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import com.swr.swrbackend.entity.DocumentRepository;
import com.swr.swrbackend.repo.DocumentRepositoryRepository;

@Service
public class DocumentRepositoryService {

    private final DocumentRepositoryRepository repository;

    private final Path repositoryRoot;

    public DocumentRepositoryService(
            DocumentRepositoryRepository repository,
            org.springframework.core.env.Environment environment) {

        this.repository = repository;

        String uploadDir = environment.getProperty("file.upload-dir", "uploads");

        this.repositoryRoot = Paths.get(uploadDir)
                        .toAbsolutePath()
                        .normalize()
                        .resolve("Repository")
                        .normalize();
        try {
            Files.createDirectories(this.repositoryRoot);
        } catch (IOException e) {
            throw new RuntimeException(
                    "Unable to create repository storage directory",
                    e
            );
        }
    }

    public List<DocumentRepository> getRootItems() {

        return repository.findByParentIdIsNullOrderByIsFolderDescDocumentNameAsc();
    }

    public List<DocumentRepository> getFolderItems(Long folderId) {
        DocumentRepository folder = getRequiredItem(folderId);
        if (!Boolean.TRUE.equals(folder.getIsFolder())) {
            throw new IllegalArgumentException(
                    "Selected item is not a folder"
            );
        }
        return repository.findByParentIdOrderByIsFolderDescDocumentNameAsc(folderId);
    }

    @Transactional
    public DocumentRepository createFolder(String folderName, Long parentId) {
        String cleanName = sanitizeName(folderName);
        validateName(cleanName);
        if (parentId != null) {
            DocumentRepository parent = getRequiredItem(parentId);
            if (!Boolean.TRUE.equals(parent.getIsFolder())) {
                throw new IllegalArgumentException(
                        "Parent item is not a folder"
                );
            }
        }
        if (parentId == null) {
            if (repository.findByParentIdIsNullAndDocumentName(cleanName) != null) {
                throw new IllegalArgumentException(
                        "A folder/file with this name already exists"
                );
            }
        } else {
            if (repository.existsByParentIdAndDocumentName(parentId, cleanName)) {
                throw new IllegalArgumentException(
                        "A folder/file with this name already exists"
                );
            }
        }
        Path folderPath = resolveChildPath(parentId, cleanName);
        try {
            Files.createDirectories(folderPath);
        } catch (IOException e) {
            throw new RuntimeException(
                    "Unable to create folder",
                    e
            );
        }
        DocumentRepository folder = new DocumentRepository();

        folder.setDocumentName(cleanName);
        folder.setFileName(null);
        folder.setFilePath(getRelativePath(folderPath));
        folder.setCategory("Repository");
        folder.setParentId(parentId);
        folder.setIsFolder(true);
        folder.setFileSize(null);
        folder.setMimeType(null);

        LocalDateTime now = LocalDateTime.now();

        folder.setCreatedAt(now);
        folder.setUpdatedAt(now);

        return repository.save(folder);
    }


    @Transactional
    public DocumentRepository uploadFile(MultipartFile file, Long parentId) {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException(
                    "Please select a file"
            );
        }
        if (parentId != null) {
            DocumentRepository parent = getRequiredItem(parentId);
            if (!Boolean.TRUE.equals(parent.getIsFolder())) {
                throw new IllegalArgumentException(
                        "Upload location is not a folder"
                );
            }
        }
        String originalName = Objects.requireNonNull(file.getOriginalFilename());
        String cleanName = sanitizeName(Paths.get(originalName)
                                .getFileName()
                                .toString()
                );

        validateName(cleanName);
        if (parentId == null) {
            if (repository.findByParentIdIsNullAndDocumentName(cleanName) != null) {
                throw new IllegalArgumentException(
                        "A file/folder with this name already exists"
                );
            }
        } else {
            if (repository.existsByParentIdAndDocumentName(parentId, cleanName)) {
                throw new IllegalArgumentException(
                        "A file/folder with this name already exists"
                );
            }
        }
        Path target = resolveChildPath(parentId, cleanName);
        try {
            Files.createDirectories(target.getParent());

            try (InputStream inputStream = file.getInputStream()) {
                Files.copy(
                    inputStream,
                    target,
                    StandardCopyOption.REPLACE_EXISTING
                );
            }
        } catch (IOException e) {
            throw new RuntimeException(
                "Unable to store repository file",
                e
            );
        }
        DocumentRepository document = new DocumentRepository();
        document.setDocumentName(cleanName);
        document.setFileName(cleanName);
        document.setFilePath(getRelativePath(target));
        document.setCategory("Repository");
        document.setParentId(parentId);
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
        Path newPath = resolveChildPath(newParentId, item.getDocumentName());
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

    private Path resolveChildPath(Long parentId, String childName) {
        Path parentPath;
        if (parentId == null) {
            parentPath = repositoryRoot;
        } else {
            DocumentRepository parent = getRequiredItem(parentId);
            if (!Boolean.TRUE.equals(parent.getIsFolder())) {
                throw new IllegalArgumentException(
                        "Parent is not a folder"
                );
            }
            parentPath = resolveStoredPath(parent.getFilePath());
        }
        Path result = parentPath.resolve(childName).normalize();
        ensureInsideRepository(result);

        return result;
    }

    private Path resolveStoredPath(String relativePath) {
        if (relativePath == null || relativePath.isBlank()) {
            throw new IllegalArgumentException(
                    "Repository path is empty"
            );
        }

        String normalized = relativePath.replace("\\", "/");
        Path result = repositoryRoot.resolve(normalized).normalize();
        ensureInsideRepository(result);

        return result;
    }

    private void ensureInsideRepository(Path path) {
        Path normalizedRoot = repositoryRoot.toAbsolutePath().normalize();
        Path normalizedPath = path.toAbsolutePath().normalize();
        if (!normalizedPath.startsWith(normalizedRoot)) {
            throw new SecurityException(
                    "Invalid repository path"
            );
        }
    }

    private String getRelativePath(Path path) {
        ensureInsideRepository(path);
        return repositoryRoot.relativize(path.toAbsolutePath().normalize())
                .toString()
                .replace(FileSystems.getDefault().getSeparator(),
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
}