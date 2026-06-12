package com.swr.swrbackend.reference.IMPLservice;

import java.util.List;
import java.util.NoSuchElementException;

import org.springframework.stereotype.Service;

import com.swr.swrbackend.DTO.InspectionCategory;
import com.swr.swrbackend.DTO.InspectionItem;
import com.swr.swrbackend.DTO.InspectionSubCategory;
import com.swr.swrbackend.reference.Idao.InspectionSubCategoryRepository;

@Service
public class InspectionSubCategoryService {
 
    private final InspectionSubCategoryRepository repository;
 
    public InspectionSubCategoryService(InspectionSubCategoryRepository repository) {
        this.repository = repository;
    }
 
    public List<InspectionSubCategory> getAll() {
        return repository.findAll();
    }
 
    public InspectionSubCategory getById(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new NoSuchElementException("SubCategory not found with id: " + id));
    }
 
    public InspectionSubCategory create(InspectionSubCategory sc) {
        validate(sc);
        Long generatedId = repository.save(sc);
        sc.setInspSubCategoryId(generatedId);
        return sc;
    }
 
    public InspectionSubCategory update(Long id, InspectionSubCategory sc) {
        // ensure record exists
        getById(id);
        validate(sc);
        sc.setInspSubCategoryId(id);
        int rows = repository.update(sc);
        if (rows == 0) {
            throw new IllegalStateException("Update failed for SubCategory id: " + id);
        }
        return sc;
    }
 
    public void delete(Long id) {
        getById(id);   // throws if not found
        repository.deleteById(id);
    }
 
 
    public List<InspectionCategory> getAllCategories() { return repository.findAllCategories(); }
 

   
    // ── Validation ──
    private void validate(InspectionSubCategory sc) {
        if (sc.getItemIdFk() == null) {
            throw new IllegalArgumentException("Item is required");
        }
        if (sc.getCategoryIdFk() == null) {
            throw new IllegalArgumentException("Category is required");
        }
        if (sc.getSubCategory() == null || sc.getSubCategory().isBlank()) {
            throw new IllegalArgumentException("Sub-category name is required");
        }
        if (sc.getSubCategory().length() > 100) {
            throw new IllegalArgumentException("Sub-category name must be ≤ 100 characters");
        }
    }

	public List<InspectionItem> getItemsByStructureType(String structureTypeFk) {
	    return repository.findItemsByStructureType(structureTypeFk);
	}

}
