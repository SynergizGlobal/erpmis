package com.swr.swrbackend.controller;

import java.util.List;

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

import com.swr.swrbackend.entity.Contractor;
import com.swr.swrbackend.service.ContractorService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/contractors")
@RequiredArgsConstructor
public class ContractorController {

    private final ContractorService service;

    @GetMapping
    public List<Contractor> getAll() {
        return service.getAll();
    }
    @GetMapping("/specializations")
    public ResponseEntity<?> getContractorSpecializations() {
        try {
            List<String> specializations = service.getContractorSpecializations();
            return ResponseEntity.ok(specializations);
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("Error fetching specializations");
        }
    }

    @GetMapping("/{id}")
    public Contractor getById(@PathVariable String id) {
        return service.getById(id);
    }
    
    
    @PostMapping
    public ResponseEntity<?> create(@RequestBody Contractor contractor) {
        try {
            return ResponseEntity.ok(service.create(contractor));
        } catch (Exception e) {
            e.printStackTrace();  // ← shows full error in console
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("Error creating contractor: " + e.getMessage());
        }
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> update(@PathVariable String id,
                                    @RequestBody Contractor contractor) {
        try {
            return ResponseEntity.ok(service.update(id, contractor));
        } catch (Exception e) {
            e.printStackTrace();  // ← shows full error in console
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("Error updating contractor: " + e.getMessage());
        }
    }
}