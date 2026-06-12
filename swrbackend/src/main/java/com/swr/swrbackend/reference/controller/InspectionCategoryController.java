package com.swr.swrbackend.reference.controller;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import com.swr.swrbackend.DTO.InspectionCategory;
import com.swr.swrbackend.reference.IMPLservice.InspectionCategoryService;

@RestController
@RequestMapping("/api/inspection-categories")
public class InspectionCategoryController {
 
    @Autowired
    private InspectionCategoryService inspectionCategoryService;
 
   
    @PostMapping
    public ResponseEntity<?> addInspectionCategory(@RequestBody InspectionCategory category) {
        try {
            InspectionCategory savedCategory = inspectionCategoryService.addInspectionCategory(category);
            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("message", "Category added successfully");
            response.put("data", savedCategory);
            return ResponseEntity.status(HttpStatus.CREATED).body(response);
        } catch (IllegalArgumentException e) {
            return createErrorResponse(HttpStatus.BAD_REQUEST, e.getMessage());
        } catch (Exception e) {
            return createErrorResponse(HttpStatus.INTERNAL_SERVER_ERROR, "An error occurred: " + e.getMessage());
        }
    }
 
    /**
     * READ - Get all inspection categories
     * GET /api/inspection-categories
     */
    @GetMapping
    public ResponseEntity<?> getAllInspectionCategories() {
        try {
            List<InspectionCategory> categories = inspectionCategoryService.getAllInspectionCategories();
            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("data", categories);
            response.put("total", categories.size());
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            return createErrorResponse(HttpStatus.INTERNAL_SERVER_ERROR, "An error occurred: " + e.getMessage());
        }
    }
 
    /**
     * READ - Get inspection category by ID
     * GET /api/inspection-categories/{inspCategoryId}
     */
    @GetMapping("/{inspCategoryId}")
    public ResponseEntity<?> getInspectionCategory(@PathVariable Long inspCategoryId) {
        try {
            InspectionCategory category = inspectionCategoryService.getInspectionCategory(inspCategoryId);
            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("data", category);
            return ResponseEntity.ok(response);
        } catch (IllegalArgumentException e) {
            return createErrorResponse(HttpStatus.BAD_REQUEST, e.getMessage());
        } catch (RuntimeException e) {
            return createErrorResponse(HttpStatus.NOT_FOUND, e.getMessage());
        } catch (Exception e) {
            return createErrorResponse(HttpStatus.INTERNAL_SERVER_ERROR, "An error occurred: " + e.getMessage());
        }
    }
 
  
 
    /**
     * UPDATE - Update existing inspection category
     * PUT /api/inspection-categories/{inspCategoryId}
     */
    @PutMapping("/{inspCategoryId}")
    public ResponseEntity<?> updateInspectionCategory(@PathVariable Long inspCategoryId, @RequestBody InspectionCategory category) {
        try {
            category.setInspCategoryId(inspCategoryId);
            InspectionCategory updatedCategory = inspectionCategoryService.updateInspectionCategory(category);
            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("message", "Category updated successfully");
            response.put("data", updatedCategory);
            return ResponseEntity.ok(response);
        } catch (IllegalArgumentException e) {
            return createErrorResponse(HttpStatus.BAD_REQUEST, e.getMessage());
        } catch (RuntimeException e) {
            return createErrorResponse(HttpStatus.NOT_FOUND, e.getMessage());
        } catch (Exception e) {
            return createErrorResponse(HttpStatus.INTERNAL_SERVER_ERROR, "An error occurred: " + e.getMessage());
        }
    }
 
    /**
     * DELETE - Delete inspection category
     * DELETE /api/inspection-categories/{inspCategoryId}
     */
   
    @DeleteMapping("/{inspCategoryId}")
    public ResponseEntity<?> deleteInspectionCategory(@PathVariable Long inspCategoryId) {
        try {
            boolean deleted = inspectionCategoryService.deleteInspectionCategory(inspCategoryId);
            if (deleted) {
                Map<String, Object> response = new HashMap<>();
                response.put("success", true);
                response.put("message", "Category deleted successfully");
                return ResponseEntity.ok(response);
            }
            return createErrorResponse(HttpStatus.NOT_FOUND, "Category not found");
        } catch (DataIntegrityViolationException e) {
            // ✅ FK constraint — must be before RuntimeException
            return createErrorResponse(HttpStatus.CONFLICT,
                "This Category is in use by one or more Inspection Sub-Categories. Remove those references first.");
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
 