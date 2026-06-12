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
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.swr.swrbackend.DTO.InspectionItem;
import com.swr.swrbackend.reference.IMPLservice.InspectionItemService;

@RestController
@RequestMapping("/api/inspection-items")
public class InspectionItemController {
 
    @Autowired
    private InspectionItemService inspectionItemService;
 
   
  
    
    @GetMapping
    public ResponseEntity<?> getAllInspectionItems() {
        try {
            List<InspectionItem> items = inspectionItemService.getAllInspectionItems();
            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("data", items);
            response.put("total", items.size());
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            return createErrorResponse(HttpStatus.INTERNAL_SERVER_ERROR, "An error occurred: " + e.getMessage());
        }
    }

    
    @GetMapping("/get-structureTypeFk")
    public ResponseEntity<List<InspectionItem>> getAllItems() {
        return ResponseEntity.ok(inspectionItemService.getAllStructureTypeFk());
    }
    
    @GetMapping("/{itemId}")
    public ResponseEntity<?> getInspectionItem(@PathVariable Long itemId) {
        try {
            InspectionItem item = inspectionItemService.getInspectionItem(itemId);
            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("data", item);
            return ResponseEntity.ok(response);
        } catch (IllegalArgumentException e) {
            return createErrorResponse(HttpStatus.BAD_REQUEST, e.getMessage());
        } catch (RuntimeException e) {
            return createErrorResponse(HttpStatus.NOT_FOUND, e.getMessage());
        } catch (Exception e) {
            return createErrorResponse(HttpStatus.INTERNAL_SERVER_ERROR, "An error occurred: " + e.getMessage());
        }
    }
    
    @PostMapping
    public ResponseEntity<?> addInspectionItem(@RequestBody InspectionItem item) {
        try {
        	
            InspectionItem savedItem = inspectionItemService.addInspectionItem(item);
            Map<String, Object> response = new HashMap<>();
            
            response.put("success", true);
            response.put("message", "Item added successfully");
            response.put("data", savedItem);
            return ResponseEntity.status(HttpStatus.CREATED).body(response);
        } catch (IllegalArgumentException e) {
            return createErrorResponse(HttpStatus.BAD_REQUEST, e.getMessage());
        } catch (Exception e) {
            return createErrorResponse(HttpStatus.INTERNAL_SERVER_ERROR, "An error occurred: " + e.getMessage());
        }
    }
 
 
    @PutMapping("/{itemId}")
    public ResponseEntity<?> updateInspectionItem(@PathVariable Long itemId, @RequestBody InspectionItem item) {
        try {
            item.setItemId(itemId);
            InspectionItem updatedItem = inspectionItemService.updateInspectionItem(item);
            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("message", "Item updated successfully");
            response.put("data", updatedItem);
            return ResponseEntity.ok(response);
        } catch (IllegalArgumentException e) {
            return createErrorResponse(HttpStatus.BAD_REQUEST, e.getMessage());
        } catch (RuntimeException e) {
            return createErrorResponse(HttpStatus.NOT_FOUND, e.getMessage());
        } catch (Exception e) {
            return createErrorResponse(HttpStatus.INTERNAL_SERVER_ERROR, "An error occurred: " + e.getMessage());
        }
    }
 
    @DeleteMapping("/{itemId}")
   public ResponseEntity<?> deleteInspectionItem(@PathVariable Long itemId) {
    try {
        boolean deleted = inspectionItemService.deleteInspectionItem(itemId);
        if (deleted) {
            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("message", "Item deleted successfully");
            return ResponseEntity.ok(response);
        }
        return createErrorResponse(HttpStatus.NOT_FOUND, "Item not found");
    } catch (DataIntegrityViolationException e) {
        // FK constraint violation — item is used by another table
        return createErrorResponse(HttpStatus.CONFLICT,
            "This Inspection Item is in use by one or more Inspection Sub-Categories. Remove those references first.");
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