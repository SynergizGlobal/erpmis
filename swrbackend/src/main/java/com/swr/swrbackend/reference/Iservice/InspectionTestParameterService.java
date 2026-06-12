package com.swr.swrbackend.reference.Iservice;

import org.springframework.stereotype.Service;

import com.swr.swrbackend.DTO.InspectionSubCategory;
import com.swr.swrbackend.reference.Idao.InspectionSubCategoryRepository;
import com.swr.swrbackend.reference.Idao.InspectionTestParameterRepository;
import com.swr.swrbackend.reference.model.InspectionTestParameter;

import java.util.List;
import java.util.NoSuchElementException;
 
@Service
public class InspectionTestParameterService {
 
    private final InspectionTestParameterRepository testParamRepo;
    private final InspectionSubCategoryRepository   subCatRepo;
 
    public InspectionTestParameterService(InspectionTestParameterRepository testParamRepo,
                                          InspectionSubCategoryRepository subCatRepo) {
        this.testParamRepo = testParamRepo;
        this.subCatRepo    = subCatRepo;
    }
 
    // ── Read ──────────────────────────────────────────────────────────────
 
    public List<InspectionTestParameter> getAll() {
        return testParamRepo.findAll();
    }
 
    public InspectionTestParameter getById(Long id) {
        return testParamRepo.findById(id)
                .orElseThrow(() -> new NoSuchElementException("Test parameter not found with id: " + id));
    }
 
    /** Cascading dropdown – sub-categories filtered by item + category */
    public List<InspectionSubCategory> getSubCategories(Long itemId, Long categoryId) {
        return testParamRepo.findSubCategoriesByItemAndCategory(itemId, categoryId);
    }
 
    // ── Lookup lists (reuse from SubCategory repo) ────────────────────────
 
  
    public Object getAllCategories() { return subCatRepo.findAllCategories(); }
 
    // ── Write ─────────────────────────────────────────────────────────────
 
    public InspectionTestParameter create(InspectionTestParameter tp) {
        validate(tp);
        Long generatedId = testParamRepo.save(tp);
        tp.setInspTestParameterId(generatedId);
        return tp;
    }
 
    public InspectionTestParameter update(Long id, InspectionTestParameter tp) {
        getById(id);   // throws if not found
        validate(tp);
        tp.setInspTestParameterId(id);
        int rows = testParamRepo.update(tp);
        if (rows == 0) {
            throw new IllegalStateException("Update failed for test parameter id: " + id);
        }
        return tp;
    }
 
    public void delete(Long id) {
        getById(id);
        testParamRepo.deleteById(id);
    }
 
    // ── Validation ────────────────────────────────────────────────────────
 
    private void validate(InspectionTestParameter tp) {
        if (tp.getItemIdFk() == null) {
            throw new IllegalArgumentException("Item is required");
        }
        if (tp.getCategoryIdFk() == null) {
            throw new IllegalArgumentException("Category is required");
        }
        if (tp.getItemSubCategoryIdFk() == null) {
            throw new IllegalArgumentException("Sub-Category is required");
        }
        if (tp.getTestDescription() == null || tp.getTestDescription().isBlank()) {
            throw new IllegalArgumentException("Test description is required");
        }
        if (tp.getTestDescription().length() > 200) {
            throw new IllegalArgumentException("Test description must be ≤ 200 characters");
        }
        if (tp.getAcceptanceCriteria() != null && tp.getAcceptanceCriteria().length() > 200) {
            throw new IllegalArgumentException("Acceptance criteria must be ≤ 200 characters");
        }
        if (tp.getUnitOfMeasure() != null && tp.getUnitOfMeasure().length() > 20) {
            throw new IllegalArgumentException("Unit of measure must be ≤ 20 characters");
        }
        if (tp.getFrequency() != null && tp.getFrequency().length() > 200) {
            throw new IllegalArgumentException("Frequency must be ≤ 200 characters");
        }
    }
}
 