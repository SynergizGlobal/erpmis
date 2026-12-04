package com.er.erbackend.controller;

import java.nio.charset.StandardCharsets;
import java.util.LinkedHashMap;
import java.util.Map;

import org.springframework.core.io.Resource;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.er.erbackend.DTO.PageResult;
import com.er.erbackend.DTO.ReferenceDto;
import com.er.erbackend.DTO.ReferenceNotFoundException;
import com.er.erbackend.DTO.StoredFile;
import com.er.erbackend.enums.UploadException;
import com.er.erbackend.service.CodesManualsService;

@RestController
@RequestMapping("/api/codes-manuals")
public class CodesManualsController {

    private final CodesManualsService service;

    public CodesManualsController(CodesManualsService service) {
        this.service = service;
    }

    
    
    @GetMapping("/{id}/view")
    public ResponseEntity<Resource> view(@PathVariable Long id) {
        return fileResponse(service.load(id), false);
    }
 
    // saves to the user's computer
    @GetMapping("/{id}/download")
    public ResponseEntity<Resource> download(@PathVariable Long id) {
        return fileResponse(service.load(id), true);
    }
 
    private ResponseEntity<Resource> fileResponse(StoredFile file, boolean asDownload) {
        ContentDisposition disposition = (asDownload
                ? ContentDisposition.attachment()
                : ContentDisposition.inline())
                .filename(file.fileName(), StandardCharsets.UTF_8)
                .build();
 
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, disposition.toString())
                .header("X-Content-Type-Options", "nosniff")
                .contentType(file.mediaType())
                .body(file.resource());
    }
 
    @ExceptionHandler(ReferenceNotFoundException.class)
    public ResponseEntity<Map<String, Object>> handleNotFound(ReferenceNotFoundException e) {
        return ResponseEntity.status(404).body(Map.of("success", false, "message", e.getMessage()));
    }
    
    
    @GetMapping
    public ResponseEntity<Map<String, Object>> list(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String type,
            @RequestParam(required = false) String discipline,
            @RequestParam(defaultValue = "title_asc") String sort,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "10") int size) {
 
        PageResult<ReferenceDto> result = service.search(search, type, discipline, sort, page, size);
 
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("success", true);
        body.put("data", result);
        return ResponseEntity.ok(body);
    }
    
    
    
    @PostMapping(value = "/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<Map<String, Object>> upload(
            @RequestParam("title") String title,
            @RequestParam("referenceNumber") String referenceNumber,
            @RequestParam("discipline") String discipline,
            @RequestParam("documentType") String documentType,
            @RequestParam("file") MultipartFile file) {
 
        Long id = service.upload(title, referenceNumber, discipline, documentType, file);
 
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("id", id);
 
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("success", true);
        body.put("message", "Uploaded successfully.");
        body.put("data", data);
        return ResponseEntity.ok(body);
    }
 
    @ExceptionHandler(UploadException.class)
    public ResponseEntity<Map<String, Object>> handleUploadError(UploadException e) {
        return ResponseEntity.badRequest().body(Map.of("success", false, "message", e.getMessage()));
    }
}
 