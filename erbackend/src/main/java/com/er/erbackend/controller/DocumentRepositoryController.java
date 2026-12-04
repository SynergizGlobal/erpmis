package com.er.erbackend.controller;

import jakarta.servlet.http.HttpSession;
import java.util.Map;
import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.io.Resource;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.er.erbackend.entity.DocumentRepository;
import com.er.erbackend.repo.DocumentRepositoryRepository;
import com.er.erbackend.service.DocumentRepositoryService;

@RestController
@RequestMapping("/api/documents")
public class DocumentRepositoryController {

	@Autowired
	private DocumentRepositoryRepository repository;
	private final DocumentRepositoryService repositoryService;

    public DocumentRepositoryController(
            DocumentRepositoryService repositoryService) {

        this.repositoryService = repositoryService;
    }

        @GetMapping("/repository")
        public ResponseEntity<?> getRepositoryDocuments(HttpSession session) {
            Object userId = session.getAttribute("userId");

            if (userId == null) {
                return ResponseEntity.status(401)
                    .body("User session expired");
            }

            return ResponseEntity.ok(
                repositoryService.getRootItems(userId.toString())
            );
        }

    
@GetMapping("/repository/{folderId}")
public ResponseEntity<?> getFolderDocuments(
        @PathVariable Long folderId,
        HttpSession session) {

    Object userId = session.getAttribute("userId");

    if (userId == null) {
        return ResponseEntity.status(401)
                .body("User session expired");
    }

    try {
        return ResponseEntity.ok(
                repositoryService.getFolderItems(
                        folderId,
                        userId.toString()));
    } catch (SecurityException e) {
        return ResponseEntity.status(403)
                .body("Access denied");
    } catch (IllegalArgumentException e) {
        return ResponseEntity.badRequest()
                .body(e.getMessage());
    }
}


    // @PostMapping("/repository/sync-mail-attachments")
    // public ResponseEntity<?> syncMailAttachments() {
    //     try {
    //         repositoryService.syncMailAttachmentsToRepository();

    //         return ResponseEntity.ok(
    //                 "Mail attachments synchronized successfully");
    //     } catch (Exception e) {
    //         e.printStackTrace();

    //         return ResponseEntity.internalServerError()
    //                 .body("Unable to synchronize mail attachments: "
    //                         + e.getMessage());
    //     }
    // }

        @GetMapping("/repository/folder/{folderId}")
        public ResponseEntity<?> getFolderItems(
                @PathVariable Long folderId,
                HttpSession session) {

            Object userId = session.getAttribute("userId");

            if (userId == null) {
                return ResponseEntity.status(401)
                    .body("User session expired");
            }

            try {
                return ResponseEntity.ok(
                    repositoryService.getFolderItems(
                        folderId,
                        userId.toString()
                    )
                );
            } catch (SecurityException e) {
                return ResponseEntity.status(403).body("Access denied");
            } catch (IllegalArgumentException e) {
                return ResponseEntity.badRequest().body(e.getMessage());
            }
        }

	@PostMapping("/repository/folder")
    public ResponseEntity<?> createFolder(
            @RequestParam String folderName,
            @RequestParam(required = false) Long parentId,
            HttpSession session) {

        Object userId = session.getAttribute("userId");

        if (userId == null) {
            return ResponseEntity.status(401)
                .body("User session expired");
        }

        try {
            return ResponseEntity.ok(
                repositoryService.createFolder(
                    folderName,
                    parentId,
                    userId.toString()
                )
            );
        } catch (SecurityException e) {
            return ResponseEntity.status(403).body("Access denied");
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

	@PostMapping(
            value = "/repository/upload",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE
        )
        public ResponseEntity<?> uploadFile(
                @RequestParam("file") MultipartFile file,
                @RequestParam(required = false) Long parentId,
                HttpSession session) {

            Object userId = session.getAttribute("userId");

            if (userId == null) {
                return ResponseEntity.status(401)
                    .body("User session expired");
            }

            try {
                return ResponseEntity.ok(
                    repositoryService.uploadFile(
                        file,
                        parentId,
                        userId.toString()
                    )
                );
            } catch (SecurityException e) {
                return ResponseEntity.status(403).body("Access denied");
            } catch (IllegalArgumentException e) {
                return ResponseEntity.badRequest().body(e.getMessage());
            }
        }

	@GetMapping("/repository/{id}/download")
    public ResponseEntity<Resource> downloadFile(@PathVariable Long id) {
        DocumentRepository document = repositoryService.getRequiredItem(id);
        Resource resource = repositoryService.loadFile(id);
        String fileName = document.getFileName() != null
                        ? document.getFileName()
                        : document.getDocumentName();

        MediaType mediaType = MediaType.APPLICATION_OCTET_STREAM;
        if (document.getMimeType() != null && !document.getMimeType().isBlank()) {
            try {
                mediaType = MediaType.parseMediaType(document.getMimeType());
            } catch (Exception ignored) {
                mediaType = MediaType.APPLICATION_OCTET_STREAM;
            }
        }
        ContentDisposition disposition = ContentDisposition
										.attachment()
										.filename(fileName)
										.build();

        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(document.getMimeType()))
                .header(
                        HttpHeaders.CONTENT_DISPOSITION,
                        "attachment; filename=\"" + document.getFileName() + "\""
                )
                .body(resource);
    }

	@PutMapping("/repository/{id}/rename")
    public ResponseEntity<?> rename(
            @PathVariable Long id,
            @RequestParam String newName) {
        try {
            DocumentRepository updated = repositoryService.rename(id, newName);
            return ResponseEntity.ok(updated);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body("Unable to rename item");
        }
    }

	 @PutMapping("/repository/{id}/move")
    public ResponseEntity<?> move(
            @PathVariable Long id,
            @RequestParam(required = false) Long newParentId) {
        try {

            DocumentRepository updated = repositoryService.move(id, newParentId);
            return ResponseEntity.ok(updated);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body("Unable to move item");
        }
    }

	@DeleteMapping("/repository/{id}")
    public ResponseEntity<?> delete(@PathVariable Long id) {
        try {
            repositoryService.delete(id);
            return ResponseEntity.ok("Repository item deleted successfully");
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body("Unable to delete item");
        }
    }

	@GetMapping("/repository/item/{id}")
    public ResponseEntity<?> getItem(@PathVariable Long id) {
        try {
            return ResponseEntity.ok(repositoryService.getRequiredItem(id));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.notFound().build();
        }
    }

	 @GetMapping("/repository/search")
    public ResponseEntity<List<DocumentRepository>> searchRepository(
            @RequestParam String query) {

        String search = query == null
                ? ""
                : query.trim().toLowerCase();

        List<DocumentRepository> results =
                repository.findAll()
                        .stream()
                        .filter(document ->
                                document.getDocumentName() != null &&
                                document.getDocumentName()
                                        .toLowerCase()
                                        .contains(search)
                        )
                        .toList();

        return ResponseEntity.ok(results);
    }

    @GetMapping("/repository/mail/incoming")
    public ResponseEntity<?> getIncomingMailAttachments(
            HttpSession session) {

        Object sessionUserId = session.getAttribute("userId");

        if (sessionUserId == null) {
            return ResponseEntity.status(401)
                    .body("User session expired");
        }

        try {
            return ResponseEntity.ok(
                    repositoryService.getUserMailAttachments(
                            sessionUserId.toString(),
                            "incoming"));
        } catch (Exception e) {
            e.printStackTrace();

            return ResponseEntity.internalServerError()
                    .body("Unable to load incoming attachments");
        }
    }

    @GetMapping("/repository/mail/outgoing")
    public ResponseEntity<?> getOutgoingMailAttachments(
            HttpSession session) {

        Object sessionUserId = session.getAttribute("userId");

        if (sessionUserId == null) {
            return ResponseEntity.status(401)
                    .body("User session expired");
        }

        try {
            return ResponseEntity.ok(
                    repositoryService.getUserMailAttachments(
                            sessionUserId.toString(),
                            "outgoing"));
        } catch (Exception e) {
            e.printStackTrace();

            return ResponseEntity.internalServerError()
                    .body("Unable to load outgoing attachments");
        }
    }
}