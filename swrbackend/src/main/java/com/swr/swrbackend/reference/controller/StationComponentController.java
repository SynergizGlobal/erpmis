package com.swr.swrbackend.reference.controller;


import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.swr.swrbackend.reference.Iservice.StationComponentService;
import com.swr.swrbackend.reference.model.StationComponent;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/station-components")
public class StationComponentController {

    @Autowired
    private StationComponentService stationComponentService;

    /**
     * CREATE - Add new station component
     * POST /api/station-components
     */
    @PostMapping
    public ResponseEntity<?> addStationComponent(@RequestBody StationComponent component) {
        try {
            StationComponent saved = stationComponentService.addStationComponent(component);
            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("message", "Component added successfully");
            response.put("data", saved);
            return ResponseEntity.status(HttpStatus.CREATED).body(response);
        } catch (IllegalArgumentException e) {
            return createErrorResponse(HttpStatus.BAD_REQUEST, e.getMessage());
        } catch (Exception e) {
            return createErrorResponse(HttpStatus.INTERNAL_SERVER_ERROR, "An error occurred: " + e.getMessage());
        }
    }

    /**
     * READ - Get all station components
     * GET /api/station-components
     */
    @GetMapping
    public ResponseEntity<?> getAllStationComponents() {
        try {
            List<StationComponent> components = stationComponentService.getAllStationComponents();
            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("data", components);
            response.put("total", components.size());
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            return createErrorResponse(HttpStatus.INTERNAL_SERVER_ERROR, "An error occurred: " + e.getMessage());
        }
    }

    /**
     * READ - Get station component by ID
     * GET /api/station-components/{id}
     */
    @GetMapping("/{id}")
    public ResponseEntity<?> getStationComponent(@PathVariable Long id) {
        try {
            StationComponent component = stationComponentService.getStationComponent(id);
            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("data", component);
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
     * UPDATE - Update existing station component
     * PUT /api/station-components/{id}
     */
    @PutMapping("/{id}")
    public ResponseEntity<?> updateStationComponent(@PathVariable Long id, @RequestBody StationComponent component) {
        try {
            component.setId(id);
            StationComponent updated = stationComponentService.updateStationComponent(component);
            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("message", "Component updated successfully");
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
     * DELETE - Delete station component
     * DELETE /api/station-components/{id}
     */
    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteStationComponent(@PathVariable Long id) {
        try {
            boolean deleted = stationComponentService.deleteStationComponent(id);
            if (deleted) {
                Map<String, Object> response = new HashMap<>();
                response.put("success", true);
                response.put("message", "Component deleted successfully");
                return ResponseEntity.ok(response);
            }
            return createErrorResponse(HttpStatus.NOT_FOUND, "Component not found");
        } catch (DataIntegrityViolationException e) {
            // FK constraint — must be before RuntimeException
            return createErrorResponse(HttpStatus.CONFLICT,
                "This Component is in use by one or more Structure Station Work records. Remove those references first.");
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
