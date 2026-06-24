package com.swr.swrbackend.reference.controller;



import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.swr.swrbackend.reference.Iservice.FormationActivityService;
import com.swr.swrbackend.reference.model.FormationActivity;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/formation-activities")
public class FormationActivityController {

    @Autowired
    private FormationActivityService formationActivityService;

    /**
     * CREATE - Add new formation activity
     * POST /api/formation-activities
     */
    @PostMapping
    public ResponseEntity<?> addFormationActivity(@RequestBody FormationActivity activity) {
        try {
            FormationActivity saved = formationActivityService.addFormationActivity(activity);
            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("message", "Activity added successfully");
            response.put("data", saved);
            return ResponseEntity.status(HttpStatus.CREATED).body(response);
        } catch (IllegalArgumentException e) {
            return createErrorResponse(HttpStatus.BAD_REQUEST, e.getMessage());
        } catch (Exception e) {
            return createErrorResponse(HttpStatus.INTERNAL_SERVER_ERROR, "An error occurred: " + e.getMessage());
        }
    }

    /**
     * READ - Get all formation activities
     * GET /api/formation-activities
     */
    @GetMapping
    public ResponseEntity<?> getAllFormationActivities() {
        try {
            List<FormationActivity> activities = formationActivityService.getAllFormationActivities();
            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("data", activities);
            response.put("total", activities.size());
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            return createErrorResponse(HttpStatus.INTERNAL_SERVER_ERROR, "An error occurred: " + e.getMessage());
        }
    }

    /**
     * READ - Get formation activity by ID
     * GET /api/formation-activities/{id}
     */
    @GetMapping("/{id}")
    public ResponseEntity<?> getFormationActivity(@PathVariable Long id) {
        try {
            FormationActivity activity = formationActivityService.getFormationActivity(id);
            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("data", activity);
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
     * UPDATE - Update existing formation activity
     * PUT /api/formation-activities/{id}
     */
    @PutMapping("/{id}")
    public ResponseEntity<?> updateFormationActivity(@PathVariable Long id, @RequestBody FormationActivity activity) {
        try {
            activity.setId(id);
            FormationActivity updated = formationActivityService.updateFormationActivity(activity);
            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("message", "Activity updated successfully");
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
     * DELETE - Delete formation activity
     * DELETE /api/formation-activities/{id}
     */
    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteFormationActivity(@PathVariable Long id) {
        try {
            boolean deleted = formationActivityService.deleteFormationActivity(id);
            if (deleted) {
                Map<String, Object> response = new HashMap<>();
                response.put("success", true);
                response.put("message", "Activity deleted successfully");
                return ResponseEntity.ok(response);
            }
            return createErrorResponse(HttpStatus.NOT_FOUND, "Activity not found");
        } catch (DataIntegrityViolationException e) {
            // FK constraint — must be before RuntimeException
            return createErrorResponse(HttpStatus.CONFLICT,
                "This Activity is in use by one or more Structure Formation records. Remove those references first.");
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