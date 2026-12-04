package com.er.erbackend.controller;

import com.er.erbackend.DTO.BridgeSummary;
import com.er.erbackend.DTO.EarthworkStretch;
import com.er.erbackend.DTO.P02Response;
import com.er.erbackend.DTO.SegmentRow;
import com.er.erbackend.service.FormationService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.net.URI;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class FormationController {

    private final FormationService service;

    // Public location where signed RFI PDFs are served (same host that serves the app online).
    @Value("${rfi.pdf.public-base-url:https://pmis-clfprojects-er.org/erpmis/Rfi-Storage/Submitted-Pdfs}")
    private String rfiPdfBaseUrl;

    public FormationController(FormationService service) {
        this.service = service;
    }

    // Open an RFI's signed PDF for the strip-chart tables (bridge / track / station).
    // Resolves the view's rfi_id -> the signed PDF file name, then 302-redirects to the PUBLIC URL
    // where that PDF is already served online. Works from anywhere (localhost or server) since it
    // just forwards the browser to the public document. 404 if the RFI has no signed PDF yet.
    @GetMapping("/rfi-doc")
    public ResponseEntity<Void> rfiDoc(@RequestParam("rfiId") String rfiId) {
        String file = service.rfiPdfFilename(rfiId);
        if (file == null) return ResponseEntity.status(HttpStatus.NOT_FOUND).build();
        String base = rfiPdfBaseUrl.endsWith("/") ? rfiPdfBaseUrl : rfiPdfBaseUrl + "/";
        return ResponseEntity.status(HttpStatus.FOUND).location(URI.create(base + file)).build();
    }

    @GetMapping("/p02")
    public P02Response p02(@RequestParam(value = "project", required = false) String project,
                           @RequestParam(value = "refresh", defaultValue = "false") boolean refresh) {
        return service.buildP02(emptyToNull(project), refresh);   // project-aware: only this project's structures/earthwork
    }

    @GetMapping("/earthwork")
    public List<EarthworkStretch> earthwork(@RequestParam(value = "project", required = false) String project,
                                            @RequestParam(value = "refresh", defaultValue = "false") boolean refresh) {
        return service.buildP02(emptyToNull(project)).earthwork;
    }

    // right-click INSPECT popup on the strip: per-layer detail (unit/qty/%/RFI/inspected) for one chainage segment
    @GetMapping("/segment")
    public List<SegmentRow> segment(@RequestParam("from") double from,
                                    @RequestParam("to") double to,
                                    @RequestParam(value = "kind", defaultValue = "fill") String kind,
                                    @RequestParam(value = "project", required = false) String project) {
        return service.segmentDetail(from, to, kind, emptyToNull(project));
    }

    // TRACK WORK strip chart (structure_type='Track Work'): per-activity per-chainage segments
    @GetMapping("/trackwork")
    public Map<String, Object> trackwork(@RequestParam(value = "project", required = false) String project) {
        return service.trackworkFromView(emptyToNull(project));
    }

    // click a track strip: per-activity detail for one chainage window (black "Track Work Details" popup)
    @GetMapping("/track_segment")
    public List<Map<String, Object>> trackSegment(@RequestParam("from") double from,
                                                  @RequestParam("to") double to,
                                                  @RequestParam(value = "project", required = false) String project) {
        return service.trackSegmentDetail(from, to, emptyToNull(project));
    }

    private static Object emptyToNull(String s) {
        return (s == null || s.isBlank()) ? null : s;   // respect the opened project; auto-pick only when none given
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

    // top-right "RFIs" button in the 3D viewer: every RFI for the whole bridge,
    // joined bridge name -> structure.structure_id -> rfi_data, shown in-place.
    @GetMapping("/bridge-rfis")
    public List<Map<String, Object>> bridgeRfis(@RequestParam("s") String structureName) {
        return service.bridgeRfis(structureName);
    }

    // Earthwork payments summary table (Earthwork & Blanketing, scope vs completed per milestone).
    @GetMapping("/earthwork-payments")
    public Map<String, Object> earthworkPayments(@RequestParam(value = "project", required = false) String project) {
        return service.earthworkPayments(emptyToNull(project));
    }

    // Station strip chart: all stations for the selected project.
    @GetMapping("/stations")
    public List<Map<String, Object>> stations(@RequestParam(value = "project", required = false) String project) {
        return service.stations(emptyToNull(project));
    }

    // Full 2D station map data (station -> component -> sub -> activities) for the Station Strip Chart page.
    @GetMapping("/station-detail")
    public Map<String, Object> stationDetail(@RequestParam(value = "project", required = false) String project) {
        return service.stationDetail(emptyToNull(project));
    }
}