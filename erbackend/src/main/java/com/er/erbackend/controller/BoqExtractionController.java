package com.er.erbackend.controller;


import com.er.erbackend.DTO.ExtractionDtos.ApproveRequest;
import com.er.erbackend.DTO.ExtractionDtos.ExtractionView;
import com.er.erbackend.DTO.ExtractionDtos.StatusView;
import com.er.erbackend.service.BoqExtractionService;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.security.Principal;

/**
 * Typical UI flow when the user presses View on a BOQ file:
 *   1. GET  /{id}/extraction            -> status NOT_STARTED / FAILED: go to 2; EXTRACTED / APPROVED: show the data
 *   2. POST /{id}/extract               -> 202, status IN_PROGRESS
 *   3. GET  /{id}/extraction (poll)     -> repeat every 2-3 s until status is EXTRACTED or FAILED
 *   4. user reviews / edits the grid, then POST /{id}/extraction/approve with the rows
 */
@RestController
@RequestMapping("/api/boq-contract-documents")
public class BoqExtractionController {

    private final BoqExtractionService service;

    public BoqExtractionController(BoqExtractionService service) { this.service = service; }

    /** Starts extraction in the background. force=true re-runs a FAILED or EXTRACTED (not yet approved) document. */
    @PostMapping("/{id}/extract")
    public ResponseEntity<StatusView> extract(@PathVariable long id,
                                              @RequestParam(defaultValue = "false") boolean force,
                                              Principal principal) {
        return ResponseEntity.status(HttpStatus.ACCEPTED).body(service.start(id, force, user(principal)));
    }

    /** Status plus, once extracted, the data for the preview grid. */
    @GetMapping("/{id}/extraction")
    public ExtractionView extraction(@PathVariable long id) {
        return service.view(id);
    }

    /** Approve & Save: stores the rows exactly as sent and marks the document APPROVED. */
    @PostMapping("/{id}/extraction/approve")
    public ExtractionView approve(@PathVariable long id, @RequestBody ApproveRequest body, Principal principal) {
        return service.approve(id, body, user(principal));
    }

    /** Schedule G: load the rows from the Excel data-structure template. */
    @PostMapping(value = "/{id}/schedule-g/import-excel", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ExtractionView importExcel(@PathVariable long id, @RequestParam("file") MultipartFile file,
                                      Principal principal) {
        try {
            return service.importScheduleGExcel(id, file.getInputStream(), user(principal));
        } catch (IOException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Cannot read the uploaded file");
        }
    }

    private static String user(Principal p) { return p == null ? "system" : p.getName(); }
}
