package com.er.erbackend.controller;

import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.regex.Pattern;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.er.erbackend.DTO.TimelineScheduleDtos.TimelineLevel;
import com.er.erbackend.service.ITimelineScheduleService;

/** Endpoints read by the Timeline Schedule page (TimelineSchedule.jsx). */
@RestController
@RequestMapping("/timeline-schedule")
public class TimelineScheduleController {

    private static final Pattern ID = Pattern.compile("[0-9a-f]{32}");

    @Autowired
    private ITimelineScheduleService timelineService;

    /**
     * One level of the schedule: { projectName, ancestors: [{id, name}], rows: [{id, name, sub, start, end, pct, planned}] }.
     * path = comma separated row ids opened so far (empty = contracts), for example /timeline-schedule/level?projectId=P01&path=ab12...,cd34...
     * The address is /timeline-schedule/level (not /timeline-schedule itself), because the exact address /timeline-schedule
     * is answered with the React index.html by the backend.
     */
    @GetMapping("/level")
    public ResponseEntity<?> getTimelineLevel(
            @RequestParam String projectId,
            @RequestParam(defaultValue = "") String path) {

        List<String> ids = Arrays.stream(path.split(",")).map(String::trim).filter(s -> !s.isEmpty()).toList();
        if (ids.size() > 5 || !ids.stream().allMatch(s -> ID.matcher(s).matches())) {
            return ResponseEntity.badRequest().body(Map.of("error", "Invalid path"));
        }
        try {
            TimelineLevel level = timelineService.getTimelineLevel(projectId.trim(), ids);
            return ResponseEntity.ok(level);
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
    public ResponseEntity<?> refreshTimeline() {
        timelineService.refreshTimelineCache();
        return ResponseEntity.ok(Map.of("status", "refreshed"));
    }
}