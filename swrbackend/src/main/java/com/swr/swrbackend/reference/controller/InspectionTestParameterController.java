package com.swr.swrbackend.reference.controller;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.swr.swrbackend.reference.Iservice.InspectionTestParameterService;
import com.swr.swrbackend.reference.model.InspectionTestParameter;

import java.util.Map;
import java.util.NoSuchElementException;
 
@RestController
@RequestMapping("/api/inspection/test-parameters")
public class InspectionTestParameterController {
 
    private final InspectionTestParameterService service;
 
    public InspectionTestParameterController(InspectionTestParameterService service) {
        this.service = service;
    }
 
    // ── GET all ───────────────────────────────────────────────────────────
    // GET /api/inspection/test-parameters
    @GetMapping
    public ResponseEntity<?> getAll() {
        return ResponseEntity.ok(service.getAll());
    }
    
    @GetMapping("/lookup/categories")
    public ResponseEntity<?> getCategories() {
        return ResponseEntity.ok(service.getAllCategories());
    }
 
 
    @GetMapping("/lookup/sub-categories")
    public ResponseEntity<?> getSubCategories(@RequestParam Long itemId,
                                               @RequestParam Long categoryId) {
        return ResponseEntity.ok(service.getSubCategories(itemId, categoryId));
    }
 
    // ── GET by ID ─────────────────────────────────────────────────────────
    // GET /api/inspection/test-parameters/{id}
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
    // POST /api/inspection/test-parameters
    // Body: { itemIdFk, categoryIdFk, itemSubCategoryIdFk,
    //         testDescription, acceptanceCriteria, unitOfMeasure, frequency }
    @PostMapping
    public ResponseEntity<?> create(@RequestBody InspectionTestParameter tp) {
        try {
            return ResponseEntity.status(HttpStatus.CREATED).body(service.create(tp));
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest().body(Map.of("error", ex.getMessage()));
        }
    }
 
    // ── UPDATE ────────────────────────────────────────────────────────────
    // PUT /api/inspection/test-parameters/{id}
    @PutMapping("/{id}")
    public ResponseEntity<?> update(@PathVariable Long id,
                                    @RequestBody InspectionTestParameter tp) {
        try {
            return ResponseEntity.ok(service.update(id, tp));
        } catch (NoSuchElementException ex) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("error", ex.getMessage()));
        } catch (IllegalArgumentException | IllegalStateException ex) {
            return ResponseEntity.badRequest().body(Map.of("error", ex.getMessage()));
        }
    }
 
    // ── DELETE ────────────────────────────────────────────────────────────
    // DELETE /api/inspection/test-parameters/{id}
   @DeleteMapping("/{id}")
    public ResponseEntity<?> delete(@PathVariable Long id) {
        try {
            service.delete(id);
            return ResponseEntity.ok(Map.of("message", "Deleted successfully"));
        } catch (DataIntegrityViolationException e) {
            // ✅ Must be before NoSuchElementException
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of("error", "This Test Parameter is in use by one or more NCR records. Remove those references first."));
        } catch (NoSuchElementException ex) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("error", ex.getMessage()));
        }
    }

   
}
 