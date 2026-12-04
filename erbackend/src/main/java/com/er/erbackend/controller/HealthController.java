package com.er.erbackend.controller;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/health")
public class HealthController {

    private final JdbcTemplate jdbc;

    public HealthController(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @GetMapping("/db")
    public Map<String, Object> db() {
        String database = jdbc.queryForObject("SELECT current_database()", String.class);
        String version = jdbc.queryForObject("SELECT version()", String.class);
        return Map.of("status", "UP", "database", database, "version", version);
    }
}
