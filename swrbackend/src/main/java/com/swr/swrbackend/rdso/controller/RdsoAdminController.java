package com.swr.swrbackend.rdso.controller;

import java.util.List;
import jakarta.servlet.http.HttpSession;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import com.swr.swrbackend.rdso.entity.RdsoCrawlerRun;
import com.swr.swrbackend.rdso.service.*;

@RestController
@RequestMapping("/api/rdso/admin")
public class RdsoAdminController {
    private final RdsoAuthorizationService auth;
    private final RdsoCrawlerService crawler;
    public RdsoAdminController(RdsoAuthorizationService auth, RdsoCrawlerService crawler) {
        this.auth = auth; this.crawler = crawler;
    }
    @PostMapping("/crawl")
    public ResponseEntity<RdsoCrawlerRun> runCrawler(HttpSession s) {
        var user = auth.requireItAdmin(s);
        return ResponseEntity.accepted().body(crawler.queue(user.getUserId(), "MANUAL"));
    }
    @GetMapping("/crawl/runs")
    public List<RdsoCrawlerRun> status(HttpSession s) { auth.requireItAdmin(s); return crawler.recentRuns(); }
    @GetMapping("/crawl/runs/{id}/logs")
    public ResponseEntity<String> logs(@PathVariable Long id, HttpSession s) {
        auth.requireItAdmin(s); return ResponseEntity.ok(crawler.get(id).getLogTail() == null ? "" : crawler.get(id).getLogTail());
    }
    @PostMapping("/import-catalog")
    public ResponseEntity<Void> importCatalog(HttpSession s) {
        auth.requireItAdmin(s);
        return ResponseEntity.accepted().build();
    }
    @PostMapping("/documents")
    public ResponseEntity<Void> createDocument(HttpSession s) {
        auth.requireItAdmin(s);
        return ResponseEntity.accepted().build();
    }
}
