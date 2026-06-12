package com.swr.swrbackend.reference.controller;


import java.util.List;
import java.util.Map;
import java.util.NoSuchElementException;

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

import com.swr.swrbackend.reference.Iservice.InspectionTypeService;
import com.swr.swrbackend.reference.model.InspectionType;
 
@RestController
@RequestMapping("/api/inspection/types")
public class InspectionTypeController {
 
    private final InspectionTypeService service;
 
    public InspectionTypeController(InspectionTypeService service) {
        this.service = service;
    }
 
    // ── GET all ───────────────────────────────────────────────────────────
    // GET /api/inspection/types
    @GetMapping
    public ResponseEntity<List<InspectionType>> getAll() {
        return ResponseEntity.ok(service.getAll());
    }
 
    // ── GET by ID ─────────────────────────────────────────────────────────
    // GET /api/inspection/types/{id}
    @GetMapping("/{id}")
    public ResponseEntity<?> getById(@PathVariable Long id) {
        try {
            return ResponseEntity.ok(service.getById(id));
        } catch (NoSuchElementException ex) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("error", ex.getMessage()));
        }
    }
 
    // ── CREATE ────────────────────────────────────────────────────────────
    // POST /api/inspection/types
    // Body: { "type": "Structural" }
    @PostMapping
    public ResponseEntity<?> create(@RequestBody InspectionType inspectionType) {
        try {
            return ResponseEntity.status(HttpStatus.CREATED)
                    .body(service.create(inspectionType));
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest()
                    .body(Map.of("error", ex.getMessage()));
        }
    }
 
    // ── UPDATE ────────────────────────────────────────────────────────────
    // PUT /api/inspection/types/{id}
    // Body: { "type": "Updated Name" }
    @PutMapping("/{id}")
    public ResponseEntity<?> update(@PathVariable Long id,
                                    @RequestBody InspectionType inspectionType) {
        try {
            return ResponseEntity.ok(service.update(id, inspectionType));
        } catch (NoSuchElementException ex) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("error", ex.getMessage()));
        } catch (IllegalArgumentException | IllegalStateException ex) {
            return ResponseEntity.badRequest()
                    .body(Map.of("error", ex.getMessage()));
        }
    }
 
    // ── DELETE ────────────────────────────────────────────────────────────
    @DeleteMapping("/{id}")
    public ResponseEntity<?> delete(@PathVariable Long id) {
        try {
            service.delete(id);
            return ResponseEntity.ok(Map.of("message", "Deleted successfully"));
        } catch (DataIntegrityViolationException e) {
            // ✅ Must be before NoSuchElementException
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of("error", "This Inspection Type is in use by one or more Quality Inspections. Remove those references first."));
        } catch (NoSuchElementException ex) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("error", ex.getMessage()));
        }
    }
}