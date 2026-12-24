package com.er.erbackend.controller;

import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.er.erbackend.DTO.ProgressTableDtos.ProgressRow;
import com.er.erbackend.service.IProgressTableService;

/** Endpoints read by the Progress Table page (ProgressTable.jsx). */
@RestController
@RequestMapping("/progress-table")
public class ProgressTableController {

    @Autowired
    private IProgressTableService progressTableService;

    /**
     * One level of the table as a JSON array of { id, name, unit, scope, done, tdc }.
     * No structureType = structure types; add structureType, then structure, component and element
     * to go one level deeper each time (the last one returns the activities).
     * The address is /progress-table/level (not /progress-table itself), because the exact address
     * /progress-table is answered with the React index.html by the backend.
     */
    @GetMapping("/level")
    public ResponseEntity<?> getProgressLevel(
            @RequestParam String projectId,
            @RequestParam(required = false) String structureType,
            @RequestParam(required = false) String structure,
            @RequestParam(required = false) String component,
            @RequestParam(required = false) String element) {
        try {
            List<ProgressRow> rows = progressTableService.getRows(projectId.trim(), structureType, structure, component, element);
            return ResponseEntity.ok(rows);
        } catch (Exception e) {
            e.printStackTrace();
            Throwable root = e;
            while (root.getCause() != null) {
                root = root.getCause();
            }
            // the page shows this text when a level cannot load
            return ResponseEntity.internalServerError().body(Map.of("error", String.valueOf(root.getMessage())));
        }
    }

    /** Reload from the database on the next request. */
    @GetMapping("/refresh")
    public ResponseEntity<?> refreshProgressTable() {
        progressTableService.refreshProgressTableCache();
        return ResponseEntity.ok(Map.of("status", "refreshed"));
    }
}
