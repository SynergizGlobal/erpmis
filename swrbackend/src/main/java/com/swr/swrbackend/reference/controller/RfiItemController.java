package com.swr.swrbackend.reference.controller;

import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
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

import com.swr.swrbackend.DTO.ApiResponse;
import com.swr.swrbackend.reference.Iservice.RfiItemService;
import com.swr.swrbackend.reference.model.ItemDTO;

@RestController
@RequestMapping("/api/items")
public class RfiItemController {

    @Autowired
    private RfiItemService itemService;

    // GET /api/items
    @GetMapping
    public ResponseEntity<ApiResponse<List<ItemDTO>>> getAllItems() {
        try {
            List<ItemDTO> items = itemService.getAllItems();
            return ResponseEntity.ok(ApiResponse.ok(items));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(ApiResponse.fail("Failed to fetch items"));
        }
    }

    // POST /api/items   body: { "item": "..." }
    @PostMapping
    public ResponseEntity<ApiResponse<ItemDTO>> addItem(@RequestBody Map<String, String> body) {
        try {
            ItemDTO saved = itemService.addItem(body.get("item"));
            return ResponseEntity.ok(ApiResponse.ok(saved, "Item added successfully"));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(ApiResponse.fail(e.getMessage()));
        } catch (Exception e) {
            String msg = e.getMessage() != null ? e.getMessage() : "Add failed";
            if (msg.toLowerCase().contains("already exists")) {
                return ResponseEntity.badRequest().body(ApiResponse.fail(msg));
            }
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(ApiResponse.fail(msg));
        }
    }

    // PUT /api/items/{id}   body: { "item": "..." }
    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<ItemDTO>> updateItem(
            @PathVariable Long id,
            @RequestBody Map<String, String> body) {
        try {
            ItemDTO updated = itemService.updateItem(id, body.get("item"));
            return ResponseEntity.ok(ApiResponse.ok(updated, "Item updated successfully"));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(ApiResponse.fail(e.getMessage()));
        } catch (Exception e) {
            String msg = e.getMessage() != null ? e.getMessage() : "Update failed";
            String lower = msg.toLowerCase();
            if (lower.contains("not found")) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND).body(ApiResponse.fail(msg));
            }
            if (lower.contains("already exists")) {
                return ResponseEntity.badRequest().body(ApiResponse.fail(msg));
            }
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(ApiResponse.fail(msg));
        }
    }

    // DELETE /api/items/{id}
    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteItem(@PathVariable Long id) {
        try {
            itemService.deleteItem(id);
            return ResponseEntity.ok(ApiResponse.ok(null, "Item deleted successfully"));
        } catch (Exception e) {
            String msg = e.getMessage() != null ? e.getMessage() : "Delete failed";
            String lower = msg.toLowerCase();
            if (lower.contains("not found")) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND).body(ApiResponse.fail(msg));
            }
            if (lower.contains("in use") || lower.contains("cannot delete")) {
                return ResponseEntity.status(HttpStatus.CONFLICT).body(ApiResponse.fail(msg));
            }
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(ApiResponse.fail(msg));
        }
    }
}