package com.er.erbackend.controller;

import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.er.erbackend.DTO.UtilityOverviewDtos.UtilityOverview;
import com.er.erbackend.service.IUtilityOverviewService;

/**
 * Endpoints read by the Utility Shifting Overview page (UtilityShifting.jsx).
 * Separate from UtilityShiftingController (the forms module) and under its own address, because /utility-shifting/...
 * is also the address of the page itself.
 */
@RestController
@RequestMapping("/utility-overview")
public class UtilityOverviewController {

    @Autowired
    private IUtilityOverviewService utilityOverviewService;

    /** { summary: {lengthCompleted, lengthNotCompleted}, types: [...], points: [...] } for one project. */
    @GetMapping("/data")
    public ResponseEntity<?> getUtilityOverview(@RequestParam String projectId) {
        try {
            UtilityOverview overview = utilityOverviewService.getUtilityOverview(projectId.trim());
            return ResponseEntity.ok(overview);
        } catch (Exception e) {
            e.printStackTrace();
            Throwable root = e;
            while (root.getCause() != null) {
                root = root.getCause();
            }
            // the page shows this text when it cannot load
            return ResponseEntity.internalServerError().body(Map.of("error", String.valueOf(root.getMessage())));
        }
    }

    /** Reload from the database on the next request. */
    @GetMapping("/refresh")
    public ResponseEntity<?> refreshUtilityOverview() {
        utilityOverviewService.refreshUtilityOverviewCache();
        return ResponseEntity.ok(Map.of("status", "refreshed"));
    }
}
