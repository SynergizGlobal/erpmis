package com.swr.swrbackend.reference.controller;


import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.swr.swrbackend.reference.Iservice.ElectricalBuildingTypeService;
import com.swr.swrbackend.reference.model.ElectricalBuildingType;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/electrical-building-types")
public class ElectricalBuildingTypeController {

    @Autowired
    private ElectricalBuildingTypeService electricalBuildingTypeService;

    /**
     * CREATE - Add new electrical building type
     * POST /api/electrical-building-types
     */
    @PostMapping
    public ResponseEntity<?> addElectricalBuildingType(@RequestBody ElectricalBuildingType buildingType) {
        try {
            ElectricalBuildingType saved = electricalBuildingTypeService.addElectricalBuildingType(buildingType);
            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("message", "Building type added successfully");
            response.put("data", saved);
            return ResponseEntity.status(HttpStatus.CREATED).body(response);
        } catch (IllegalArgumentException e) {
            return createErrorResponse(HttpStatus.BAD_REQUEST, e.getMessage());
        } catch (Exception e) {
            return createErrorResponse(HttpStatus.INTERNAL_SERVER_ERROR, "An error occurred: " + e.getMessage());
        }
    }

    /**
     * READ - Get all electrical building types
     * GET /api/electrical-building-types
     */
    @GetMapping
    public ResponseEntity<?> getAllElectricalBuildingTypes() {
        try {
            List<ElectricalBuildingType> buildingTypes = electricalBuildingTypeService.getAllElectricalBuildingTypes();
            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("data", buildingTypes);
            response.put("total", buildingTypes.size());
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            return createErrorResponse(HttpStatus.INTERNAL_SERVER_ERROR, "An error occurred: " + e.getMessage());
        }
    }

    /**
     * READ - Get electrical building type by ID
     * GET /api/electrical-building-types/{id}
     */
    @GetMapping("/{id}")
    public ResponseEntity<?> getElectricalBuildingType(@PathVariable Long id) {
        try {
            ElectricalBuildingType buildingType = electricalBuildingTypeService.getElectricalBuildingType(id);
            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("data", buildingType);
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
     * UPDATE - Update existing electrical building type
     * PUT /api/electrical-building-types/{id}
     */
    @PutMapping("/{id}")
    public ResponseEntity<?> updateElectricalBuildingType(@PathVariable Long id, @RequestBody ElectricalBuildingType buildingType) {
        try {
            buildingType.setId(id);
            ElectricalBuildingType updated = electricalBuildingTypeService.updateElectricalBuildingType(buildingType);
            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("message", "Building type updated successfully");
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

    /**
     * DELETE - Delete electrical building type
     * DELETE /api/electrical-building-types/{id}
     */
    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteElectricalBuildingType(@PathVariable Long id) {
        try {
            boolean deleted = electricalBuildingTypeService.deleteElectricalBuildingType(id);
            if (deleted) {
                Map<String, Object> response = new HashMap<>();
                response.put("success", true);
                response.put("message", "Building type deleted successfully");
                return ResponseEntity.ok(response);
            }
            return createErrorResponse(HttpStatus.NOT_FOUND, "Building type not found");
        } catch (DataIntegrityViolationException e) {
            // FK constraint — must be before RuntimeException
            return createErrorResponse(HttpStatus.CONFLICT,
                "This Building Type is in use by one or more Structure Electrical Facility records. Remove those references first.");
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
