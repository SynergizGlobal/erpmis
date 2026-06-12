package com.swr.swrbackend.reference.controller;


import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.swr.swrbackend.DTO.InspectionCategory;
import com.swr.swrbackend.DTO.InspectionItem;
import com.swr.swrbackend.DTO.InspectionSubCategory;
import com.swr.swrbackend.reference.IMPLservice.InspectionSubCategoryService;

import org.springframework.dao.DataIntegrityViolationException;
import java.util.List;
import java.util.Map;
import java.util.NoSuchElementException;
 
@RestController
@RequestMapping("/api/inspection/sub-categories")

public class InspectionSubCategoryController {
 
    private final InspectionSubCategoryService service;
 
    public InspectionSubCategoryController(InspectionSubCategoryService service) {
        this.service = service;
    }
 
    // ── GET all sub-categories ─────────────────────────────────────────────
    @GetMapping
    public ResponseEntity<List<InspectionSubCategory>> getAll() {
        return ResponseEntity.ok(service.getAll());
    }
    
    @GetMapping("/categories")
    public ResponseEntity<List<InspectionCategory>> getAllCategories() {
        return ResponseEntity.ok(service.getAllCategories());
    }

 
   
    @GetMapping("/items-by-structure")
    public ResponseEntity<List<InspectionItem>> getItemsByStructure(
            @RequestParam String structureType) {
        return ResponseEntity.ok(service.getItemsByStructureType(structureType));
    }
 
    // ── GET single sub-category ────────────────────────────────────────────
    @GetMapping("/{id}")
    public ResponseEntity<?> getById(@PathVariable Long id) {
        try {
            return ResponseEntity.ok(service.getById(id));
        } catch (NoSuchElementException ex) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("error", ex.getMessage()));
        }
    }
 
    // ── CREATE ─────────────────────────────────────────────────────────────
    @PostMapping
    public ResponseEntity<?> create(@RequestBody InspectionSubCategory sc) {
        try {
            InspectionSubCategory created = service.create(sc);
            return ResponseEntity.status(HttpStatus.CREATED).body(created);
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest().body(Map.of("error", ex.getMessage()));
        }
    }
 
    // ── UPDATE ─────────────────────────────────────────────────────────────
    @PutMapping("/{id}")
    public ResponseEntity<?> update(@PathVariable Long id,
                                    @RequestBody InspectionSubCategory sc) {
        try {
            return ResponseEntity.ok(service.update(id, sc));
        } catch (NoSuchElementException ex) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("error", ex.getMessage()));
        } catch (IllegalArgumentException | IllegalStateException ex) {
            return ResponseEntity.badRequest().body(Map.of("error", ex.getMessage()));
        }
    }
 
    // ── DELETE ─────────────────────────────────────────────────────────────


    @DeleteMapping("/{id}")
    public ResponseEntity<?> delete(@PathVariable Long id) {
        try {
            service.delete(id);
            return ResponseEntity.ok(Map.of("message", "Deleted successfully"));
        } catch (DataIntegrityViolationException e) {
            // ✅ FK constraint — sub-category is used by Inspection_test_parameters
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of("error", "This Sub-Category is in use by one or more Test Parameters. Remove those references first."));
        } catch (NoSuchElementException ex) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("error", ex.getMessage()));
        }
    }

   
}
 
