package com.swr.swrbackend.reference.Iservice;

import java.util.List;
import java.util.NoSuchElementException;

import org.springframework.stereotype.Service;

import com.swr.swrbackend.reference.Idao.InspectionTypeRepository;
import com.swr.swrbackend.reference.model.InspectionType;

@Service
public class InspectionTypeService {
 
    private final InspectionTypeRepository repository;
 
    public InspectionTypeService(InspectionTypeRepository repository) {
        this.repository = repository;
    }
 
    public List<InspectionType> getAll() {
        return repository.findAll();
    }
 
    public InspectionType getById(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new NoSuchElementException("Inspection type not found with id: " + id));
    }
 
    public InspectionType create(InspectionType inspectionType) {
        validate(inspectionType, null);
        Long generatedId = repository.save(inspectionType);
        inspectionType.setInspTypeId(generatedId);
        return inspectionType;
    }
 
    public InspectionType update(Long id, InspectionType inspectionType) {
        getById(id);   // throws if not found
        validate(inspectionType, id);
        inspectionType.setInspTypeId(id);
        int rows = repository.update(inspectionType);
        if (rows == 0) {
            throw new IllegalStateException("Update failed for inspection type id: " + id);
        }
        return inspectionType;
    }
 
    public void delete(Long id) {
        getById(id);
        repository.deleteById(id);
    }
 
    // ── Validation ────────────────────────────────────────────────────────
 
    private void validate(InspectionType inspectionType, Long excludeId) {
        if (inspectionType.getType() == null || inspectionType.getType().isBlank()) {
            throw new IllegalArgumentException("Type is required");
        }
        if (inspectionType.getType().length() > 30) {
            throw new IllegalArgumentException("Type must be ≤ 30 characters");
        }
        if (repository.existsByType(inspectionType.getType().trim(), excludeId)) {
            throw new IllegalArgumentException("An inspection type with this name already exists");
        }
    }
}