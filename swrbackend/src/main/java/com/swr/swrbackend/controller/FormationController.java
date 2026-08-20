package com.swr.swrbackend.controller;

import com.swr.swrbackend.DTO.BridgeSummary;
import com.swr.swrbackend.DTO.EarthworkStretch;
import com.swr.swrbackend.DTO.P02Response;
import com.swr.swrbackend.service.FormationService;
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
    public P02Response p02() {
        return service.buildP02(null);
    }

    @GetMapping("/earthwork")
    public List<EarthworkStretch> earthwork() {
        return service.buildP02(null).earthwork;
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
