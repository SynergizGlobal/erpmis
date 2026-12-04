package com.er.erbackend.controller;

import com.er.erbackend.service.ExceptionReportService;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/exception-report")
public class ExceptionReportController {

    private final ExceptionReportService service;

    public ExceptionReportController(ExceptionReportService service) {
        this.service = service;
    }

    /** Summary cards and one row per structure, for one project (e.g. ?projectId=P01). */
    @GetMapping(produces = MediaType.APPLICATION_JSON_VALUE)
    public String report(@RequestParam String projectId) {
        return service.report(projectId.trim());
    }

    /** What is cached, how long it took, and the last error (open in the browser to diagnose). */
    @GetMapping(value = "/status", produces = MediaType.APPLICATION_JSON_VALUE)
    public String status() {
        return service.status();
    }

    /** Reload the cached data from the database right now. */
    @GetMapping(value = "/refresh", produces = MediaType.APPLICATION_JSON_VALUE)
    public String refresh() {
        service.refresh();
        return "{\"status\":\"refreshed\"}";
    }

    /** Everything shown in the details popup for one structure. */
    @GetMapping(value = "/structures/{id}", produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<String> structure(@PathVariable int id) {
        return service.structure(id)
                .map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    /** Show the real reason in the response body (open the Network tab > Response) instead of a bare 500. */
    @ExceptionHandler(Exception.class)
    public ResponseEntity<String> failed(Exception e) {
        Throwable root = e;
        while (root.getCause() != null) {
            root = root.getCause();
        }
        String msg = String.valueOf(root.getMessage()).replace("\\", " ").replace("\"", "'").replace("\n", " ");
        return ResponseEntity.internalServerError().contentType(MediaType.APPLICATION_JSON)
                .body("{\"error\":\"" + msg + "\"}");
    }
}

