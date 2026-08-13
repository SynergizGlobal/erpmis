package com.swr.swrbackend.rdso.controller;

import java.util.List;
import jakarta.servlet.http.HttpSession;
import org.springframework.core.io.Resource;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import com.swr.swrbackend.rdso.dto.*;
import com.swr.swrbackend.rdso.service.*;

@RestController
@RequestMapping("/api/rdso")
public class RdsoLibraryController {
    private final RdsoAuthorizationService auth;
    private final RdsoLibraryService library;
    private final RdsoStorageService storage;
    private final RdsoMailService mail;

    public RdsoLibraryController(RdsoAuthorizationService auth, RdsoLibraryService library,
            RdsoStorageService storage, RdsoMailService mail) {
        this.auth = auth; this.library = library; this.storage = storage; this.mail = mail;
    }
    @GetMapping("/categories")
    public List<RdsoCategoryDto> categories(HttpSession s) { auth.requireAuthenticated(s); return library.listCategories(); }
    @GetMapping("/categories/{id}/subheads")
    public List<RdsoSubheadDto> subheads(@PathVariable Long id, HttpSession s) { auth.requireAuthenticated(s); return library.listSubheads(id); }
    @GetMapping("/subheads/{id}/drawings")
    public List<RdsoDrawingDto> drawings(@PathVariable Long id, HttpSession s) { auth.requireAuthenticated(s); return library.listDrawings(id); }
    @GetMapping("/drawings/{id}/files")
    public List<RdsoFileDto> files(@PathVariable Long id, HttpSession s) { auth.requireAuthenticated(s); return library.listCurrentFiles(id); }
    @GetMapping("/files/{id}/view")
    public ResponseEntity<Resource> view(@PathVariable Long id, HttpSession s) { auth.requireAuthenticated(s); return storage.open(library.getFile(id), false); }
    @GetMapping("/files/{id}/download")
    public ResponseEntity<Resource> download(@PathVariable Long id, HttpSession s) { auth.requireAuthenticated(s); return storage.open(library.getFile(id), true); }
    @PostMapping("/files/{id}/send-mail")
    public ResponseEntity<Void> sendMail(@PathVariable Long id, @RequestBody SendRdsoMailRequest request, HttpSession s) {
        if (request.recipient() == null || !request.recipient().matches("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$")) {
            throw new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.BAD_REQUEST, "Valid recipient email is required");
        }
        auth.requireAuthenticated(s); mail.send(library.getFile(id), request.recipient(), request.message()); return ResponseEntity.accepted().build();
    }
}
