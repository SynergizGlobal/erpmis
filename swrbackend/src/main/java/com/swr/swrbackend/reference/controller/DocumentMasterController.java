package com.swr.swrbackend.reference.controller;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import com.swr.swrbackend.reference.Iservice.DocumentMasterService;
import com.swr.swrbackend.reference.model.DocumentMaster;

@RestController
@RequestMapping("/api/document-master")
public class DocumentMasterController {

    @Autowired
    private DocumentMasterService documentMasterService;

    @GetMapping
    public ResponseEntity<?> getAllDocuments() {
        try {
            List<DocumentMaster> documents = documentMasterService.getAllDocuments();
            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("data", documents);
            response.put("total", documents.size());
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            return createErrorResponse(HttpStatus.INTERNAL_SERVER_ERROR, "An error occurred: " + e.getMessage());
        }
    }

    @GetMapping("/{documentId}")
    public ResponseEntity<?> getDocument(@PathVariable Long documentId) {
        try {
            DocumentMaster document = documentMasterService.getDocument(documentId);
            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("data", document);
            return ResponseEntity.ok(response);
        } catch (IllegalArgumentException e) {
            return createErrorResponse(HttpStatus.BAD_REQUEST, e.getMessage());
        } catch (RuntimeException e) {
            return createErrorResponse(HttpStatus.NOT_FOUND, e.getMessage());
        } catch (Exception e) {
            return createErrorResponse(HttpStatus.INTERNAL_SERVER_ERROR, "An error occurred: " + e.getMessage());
        }
    }

    @PostMapping
    public ResponseEntity<?> addDocument(@RequestBody DocumentMaster document) {
        try {
            DocumentMaster savedDocument = documentMasterService.addDocument(document);
            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("message", "Document added successfully");
            response.put("data", savedDocument);
            return ResponseEntity.status(HttpStatus.CREATED).body(response);
        } catch (IllegalArgumentException e) {
            return createErrorResponse(HttpStatus.BAD_REQUEST, e.getMessage());
        } catch (Exception e) {
            return createErrorResponse(HttpStatus.INTERNAL_SERVER_ERROR, "An error occurred: " + e.getMessage());
        }
    }

    @PutMapping("/{documentId}")
    public ResponseEntity<?> updateDocument(@PathVariable Long documentId, @RequestBody DocumentMaster document) {
        try {
            document.setDocumentId(documentId);
            DocumentMaster updatedDocument = documentMasterService.updateDocument(document);
            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("message", "Document updated successfully");
            response.put("data", updatedDocument);
            return ResponseEntity.ok(response);
        } catch (IllegalArgumentException e) {
            return createErrorResponse(HttpStatus.BAD_REQUEST, e.getMessage());
        } catch (RuntimeException e) {
            return createErrorResponse(HttpStatus.NOT_FOUND, e.getMessage());
        } catch (Exception e) {
            return createErrorResponse(HttpStatus.INTERNAL_SERVER_ERROR, "An error occurred: " + e.getMessage());
        }
    }

    @DeleteMapping("/{documentId}")
    public ResponseEntity<?> deleteDocument(@PathVariable Long documentId) {
        try {
            boolean deleted = documentMasterService.deleteDocument(documentId);
            if (deleted) {
                Map<String, Object> response = new HashMap<>();
                response.put("success", true);
                response.put("message", "Document deleted successfully");
                return ResponseEntity.ok(response);
            }
            return createErrorResponse(HttpStatus.NOT_FOUND, "Document not found");
        } catch (DataIntegrityViolationException e) {
            return createErrorResponse(HttpStatus.CONFLICT,
                "This Document is in use by one or more records. Remove those references first.");
        } catch (IllegalArgumentException e) {
            return createErrorResponse(HttpStatus.BAD_REQUEST, e.getMessage());
        } catch (RuntimeException e) {
            return createErrorResponse(HttpStatus.NOT_FOUND, e.getMessage());
        } catch (Exception e) {
            return createErrorResponse(HttpStatus.INTERNAL_SERVER_ERROR, "An error occurred: " + e.getMessage());
        }
    }

    private ResponseEntity<?> createErrorResponse(HttpStatus status, String message) {
        Map<String, Object> errorResponse = new HashMap<>();
        errorResponse.put("success", false);
        errorResponse.put("message", message);
        return ResponseEntity.status(status).body(errorResponse);
    }
}