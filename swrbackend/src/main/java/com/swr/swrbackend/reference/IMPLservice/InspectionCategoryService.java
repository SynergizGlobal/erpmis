package com.swr.swrbackend.reference.IMPLservice;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.swr.swrbackend.DTO.InspectionCategory;
import com.swr.swrbackend.reference.Idao.InspectionCategoryRepository;

import jakarta.transaction.Transactional;

@Service
@Transactional
public class InspectionCategoryService {
	
	   @Autowired
	    private InspectionCategoryRepository inspectionCategoryRepository;
	 
	   
	   public InspectionCategory addInspectionCategory(InspectionCategory category) {
	        validateInspectionCategory(category, false);
	        
	        // Check for duplicate category name
	        if (inspectionCategoryRepository.existsByCategory(category.getCategory())) {
	            throw new IllegalArgumentException("Category already exists: " + category.getCategory());
	        }
	 
	        Long generatedId = inspectionCategoryRepository.save(category);
	        category.setInspCategoryId(generatedId);
	        return category;
	    }
	   
	   public List<InspectionCategory> getAllInspectionCategories() {
	        return inspectionCategoryRepository.findAll();
	    }
	   
	 
	   
	   public InspectionCategory getInspectionCategory(Long inspCategoryId) {
	        
	        
	        InspectionCategory category = inspectionCategoryRepository.findById(inspCategoryId);
	        if (category == null) {
	            throw new RuntimeException("Category not found with ID: " + inspCategoryId);
	        }
	        return category;
	    }
	 
	   
	   public InspectionCategory updateInspectionCategory(InspectionCategory category) {
	        if (category.getInspCategoryId() == null || category.getInspCategoryId() <= 0) {
	            throw new IllegalArgumentException("Category ID is required for update");
	        }
	        
	        // Check if category exists
	        InspectionCategory existingCategory = inspectionCategoryRepository.findById(category.getInspCategoryId());
	        if (existingCategory == null) {
	            throw new RuntimeException("Category not found with ID: " + category.getInspCategoryId());
	        }
	 
	   
	 
	        // Check for duplicate category name (excluding current category)
	        if (inspectionCategoryRepository.existsByCategoryExcludingId(category.getCategory(), category.getInspCategoryId())) {
	            throw new IllegalArgumentException("Category already exists: " + category.getCategory());
	        }
	 
	        int result = inspectionCategoryRepository.update(category);
	        
	        if (result > 0) {
	            return category;
	        }
	        throw new RuntimeException("Failed to update inspection category");
	    }  
	   
	   
	   public boolean deleteInspectionCategory(Long inspCategoryId) {
	        if (inspCategoryId == null || inspCategoryId <= 0) {
	            throw new IllegalArgumentException("Invalid category ID");
	        }
	        
	        // Check if category exists
	        if (inspectionCategoryRepository.findById(inspCategoryId) == null) {
	            throw new RuntimeException("Category not found with ID: " + inspCategoryId);
	        }
	        
	        int result = inspectionCategoryRepository.deleteById(inspCategoryId);
	        return result > 0;
	    }
	   
	    private void validateInspectionCategory(InspectionCategory category, boolean isUpdate) {
	        // Validate category name
	        if (category.getCategory() == null || category.getCategory().trim().isEmpty()) {
	            throw new IllegalArgumentException("Category name is required");
	        }
	        
	        String categoryName = category.getCategory().trim();
	        if (categoryName.length() > 50) {
	            throw new IllegalArgumentException("Category name must be max 50 characters");
	        }
	        category.setCategory(categoryName);
	    }
}