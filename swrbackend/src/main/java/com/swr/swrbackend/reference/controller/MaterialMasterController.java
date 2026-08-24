package com.swr.swrbackend.reference.controller;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DataIntegrityViolationException;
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
import com.swr.swrbackend.reference.Iservice.MaterialMasterService;
import com.swr.swrbackend.reference.model.MaterialMaster;

@RestController
@RequestMapping("/api/material-master")
public class MaterialMasterController {

    @Autowired
    private MaterialMasterService materialMasterService;

    @GetMapping
    public ResponseEntity<?> getAllMaterials() {
        try {
            List<MaterialMaster> materials = materialMasterService.getAllMaterials();
            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("data", materials);
            response.put("total", materials.size());
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            return createErrorResponse(HttpStatus.INTERNAL_SERVER_ERROR, "An error occurred: " + e.getMessage());
        }
    }

    @GetMapping("/{materialCode}")
    public ResponseEntity<?> getMaterial(@PathVariable String materialCode) {
        try {
            MaterialMaster material = materialMasterService.getMaterial(materialCode);
            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("data", material);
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
    public ResponseEntity<?> addMaterial(@RequestBody MaterialMaster material) {
        try {
            MaterialMaster saved = materialMasterService.addMaterial(material);
            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("message", "Material added successfully");
            response.put("data", saved);
            return ResponseEntity.status(HttpStatus.CREATED).body(response);
        } catch (IllegalArgumentException e) {
            return createErrorResponse(HttpStatus.BAD_REQUEST, e.getMessage());
        } catch (Exception e) {
            return createErrorResponse(HttpStatus.INTERNAL_SERVER_ERROR, "An error occurred: " + e.getMessage());
        }
    }

    @PutMapping("/{materialCode}")
    public ResponseEntity<?> updateMaterial(@PathVariable String materialCode, @RequestBody MaterialMaster material) {
        try {
            material.setMaterialCode(materialCode);
            MaterialMaster updated = materialMasterService.updateMaterial(material);
            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("message", "Material updated successfully");
            response.put("data", updated);
            return ResponseEntity.ok(response);
        } catch (IllegalArgumentException e) {
            return createErrorResponse(HttpStatus.BAD_REQUEST, e.getMessage());
        } catch (RuntimeException e) {
            return createErrorResponse(HttpStatus.NOT_FOUND, e.getMessage());
        } catch (Exception e) {
            return createErrorResponse(HttpStatus.INTERNAL_SERVER_ERROR, "An error occurred: " + e.getMessage());
        }
    }

    @DeleteMapping("/{materialCode}")
    public ResponseEntity<?> deleteMaterial(@PathVariable String materialCode) {
        try {
            boolean deleted = materialMasterService.deleteMaterial(materialCode);
            if (deleted) {
                Map<String, Object> response = new HashMap<>();
                response.put("success", true);
                response.put("message", "Material deleted successfully");
                return ResponseEntity.ok(response);
            }
            return createErrorResponse(HttpStatus.NOT_FOUND, "Material not found");
        } catch (DataIntegrityViolationException e) {
            return createErrorResponse(HttpStatus.CONFLICT,
                "This Material is in use by one or more records. Remove those references first.");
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