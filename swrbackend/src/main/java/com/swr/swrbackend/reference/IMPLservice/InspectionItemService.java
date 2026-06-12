package com.swr.swrbackend.reference.IMPLservice;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.swr.swrbackend.DTO.InspectionItem;
import com.swr.swrbackend.reference.Idao.InspectionItemRepository;

import jakarta.transaction.Transactional;

@Service
@Transactional
public class InspectionItemService {

	    @Autowired
	    private InspectionItemRepository inspectionItemRepository;
	    
	    
	    public InspectionItem addInspectionItem(InspectionItem item) {
	        validateInspectionItem(item, false);
	        
	        // Check for duplicate item code
	        if (inspectionItemRepository.existsByItemCode(item.getItemCode())) {
	            throw new IllegalArgumentException("Item Code already exists: " + item.getItemCode());
	        }
	 
	        Long generatedId = inspectionItemRepository.save(item);
	        item.setItemId(generatedId);
	        return item;
	    }
	    
	    public List<InspectionItem> getAllInspectionItems() {
	        return inspectionItemRepository.findAll();
	    }
	    
	    public InspectionItem getInspectionItem(Long itemId) {
	        if (itemId == null || itemId <= 0) {
	            throw new IllegalArgumentException("Invalid item ID");
	        }
	        
	        InspectionItem item = inspectionItemRepository.findById(itemId);
	        if (item == null) {
	            throw new RuntimeException("Item not found with ID: " + itemId);
	        }
	        return item;
	    }
	    
	    
	    
	    public InspectionItem updateInspectionItem(InspectionItem item) {
	        if (item.getItemId() == null || item.getItemId() <= 0) {
	            throw new IllegalArgumentException("Item ID is required for update");
	        }
	        
	        // Check if item exists
	        InspectionItem existingItem = inspectionItemRepository.findById(item.getItemId());
	        if (existingItem == null) {
	            throw new RuntimeException("Item not found with ID: " + item.getItemId());
	        }
	 
	        validateInspectionItem(item, true);
	 
	        // Check for duplicate item code (excluding current item)
	        if (inspectionItemRepository.existsByItemCodeExcludingId(item.getItemCode(), item.getItemId())) {
	            throw new IllegalArgumentException("Item Code already exists: " + item.getItemCode());
	        }
	 
	        int result = inspectionItemRepository.update(item);
	        
	        if (result > 0) {
	            return item;
	        }
	        throw new RuntimeException("Failed to update inspection item");
	    }
	    
	    
	    
	    public boolean deleteInspectionItem(Long itemId) {
	        if (itemId == null || itemId <= 0) {
	            throw new IllegalArgumentException("Invalid item ID");
	        }
	        
	        // Check if item exists
	        if (inspectionItemRepository.findById(itemId) == null) {
	            throw new RuntimeException("Item not found with ID: " + itemId);
	        }
	        
	        int result = inspectionItemRepository.deleteById(itemId);
	        return result > 0;
	    }
	 
	    private void validateInspectionItem(InspectionItem item, boolean isUpdate) {
	        // Validate structure type
	        if (item.getStructureTypeFk() == null ) {
	            throw new IllegalArgumentException("Structure Type is required and must be valid");
	        }
	        
	        // Validate item code
	        if (item.getItemCode() == null || item.getItemCode().trim().isEmpty()) {
	            throw new IllegalArgumentException("Item Code is required");
	        }
	        
	        String itemCode = item.getItemCode().trim().toUpperCase();
	        if (itemCode.length() > 5) {
	            throw new IllegalArgumentException("Item Code must be max 5 characters");
	        }
	        item.setItemCode(itemCode);
	        
	        // Validate item name
	        if (item.getItemName() == null || item.getItemName().trim().isEmpty()) {
	            throw new IllegalArgumentException("Item Name is required");
	        }
	        
	        String itemName = item.getItemName().trim();
	        if (itemName.length() > 50) {
	            throw new IllegalArgumentException("Item Name must be max 50 characters");
	        }
	        item.setItemName(itemName);
	    }

		public List<InspectionItem> getAllStructureTypeFk() {
			
			return inspectionItemRepository.getAllStructureTypeFk();
		}
	    
	    
}
