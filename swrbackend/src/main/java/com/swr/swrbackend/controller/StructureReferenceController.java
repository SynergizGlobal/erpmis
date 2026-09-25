package com.swr.swrbackend.controller;

import com.swr.swrbackend.DTO.StructureReferenceRequest;
import com.swr.swrbackend.entity.StructureReference;
import com.swr.swrbackend.service.StructureReferenceService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/quality/structure-references")
@RequiredArgsConstructor
public class StructureReferenceController {

    private final StructureReferenceService structureReferenceService;

    @PostMapping
    public ResponseEntity<StructureReferenceService.CreateResult> create(
            @Valid @RequestBody StructureReferenceRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(structureReferenceService.create(request));
    }

    @GetMapping
    public ResponseEntity<List<StructureReference>> list(@RequestParam String contractId) {
        return ResponseEntity.ok(structureReferenceService.listByContract(contractId));
    }
}
