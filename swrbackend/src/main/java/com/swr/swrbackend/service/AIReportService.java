package com.swr.swrbackend.service;

import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

@Service
public class AIReportService implements IAIReportService {

    @Autowired
    private OpenAIService openAIService;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Override
    public List<Map<String, Object>> generateReport(String userInput) throws Exception {

        if (userInput == null || userInput.trim().isEmpty()) {
            throw new RuntimeException("User input cannot be empty");
        }

        // Step 1: Generate SQL from AI
        String sql = openAIService.generateSQL(userInput);

        System.out.println("Generated SQL: " + sql);

        // Step 2: Validate SQL
        validateSQL(sql);

        // Step 3: Enforce LIMIT (important for performance)
        sql = enforceLimit(sql);

        // Step 4: Execute Query
        return jdbcTemplate.queryForList(sql);
    }

    private void validateSQL(String sql) {
        String lower = sql.toLowerCase().trim();

        // Only SELECT allowed
        if (!lower.startsWith("select")) {
            throw new RuntimeException("Only SELECT queries allowed");
        }

        // Block dangerous keywords
        if (lower.contains("delete") || lower.contains("update") ||
            lower.contains("drop") || lower.contains("insert") ||
            lower.contains("alter") || lower.contains("truncate")) {
            throw new RuntimeException("Dangerous query blocked");
        }
    }

    private String enforceLimit(String sql) {
        String lower = sql.toLowerCase();

        // For MSSQL → add TOP if not present
        if (!lower.contains("top")) {
            return sql.replaceFirst("(?i)select", "SELECT TOP 100");
        }

        return sql;
    }
}