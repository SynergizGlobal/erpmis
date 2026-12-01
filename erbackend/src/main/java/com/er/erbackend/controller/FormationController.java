package com.er.erbackend.controller;

import com.er.erbackend.DTO.BridgeSummary;
import com.er.erbackend.DTO.EarthworkStretch;
import com.er.erbackend.DTO.P02Response;
import com.er.erbackend.DTO.SegmentRow;
import com.er.erbackend.service.FormationService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class FormationController {

    private final FormationService service;

    public FormationController(FormationService service) {
        this.service = service;
    }

    @GetMapping("/p02")
    public P02Response p02(@RequestParam(value = "refresh", defaultValue = "false") boolean refresh) {
        return service.buildP02Cached(refresh);   // cached by default; ⟳ Reload sends refresh=true to re-query the live DB
    }

    @GetMapping("/earthwork")
    public List<EarthworkStretch> earthwork(@RequestParam(value = "refresh", defaultValue = "false") boolean refresh) {
        return service.buildP02Cached(refresh).earthwork;
    }

    // right-click INSPECT popup on the strip: per-layer detail (unit/qty/%/RFI/inspected) for one chainage segment
    @GetMapping("/segment")
    public List<SegmentRow> segment(@RequestParam("from") double from,
                                    @RequestParam("to") double to,
                                    @RequestParam(value = "kind", defaultValue = "fill") String kind) {
        return service.segmentDetail(from, to, kind);
    }

    @GetMapping("/bridges")
    public List<BridgeSummary> bridges() {
        return service.apiBridges();
    }

    @GetMapping("/bridge")
    public ResponseEntity<?> bridge(@RequestParam("s") String structureName) {
        BridgeSummary.Detail d = service.apiBridge(structureName);
        if (d == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "not found"));
        }
        return ResponseEntity.ok(d);
    }
}
