package com.er.erbackend.repo;

import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/**
 * Read-only access to the erpmis views. The SQL lives in src/main/resources/sql:
 * common.sql is shared, report.sql builds the list JSON, detail.sql builds the popup JSON.
 * PostgreSQL returns the finished JSON text, so no entity classes are needed.
 */
@Repository
public class ExceptionReportRepository {

    private final JdbcTemplate jdbc;
    private final String reportSql;
    private final String detailSql;
    private final String detailAllSql;

    public ExceptionReportRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
        String common = load("sql/common.sql");
        this.reportSql = common + "\n" + load("sql/report.sql");
        String detail = load("sql/detail.sql");
        this.detailSql = common + "\n" + detail;
        this.detailAllSql = common + "\n" + detail.replace("WHERE r.id = ?", "");
    }

    /** JSON: { summary, structures } for one project. */
    public String report(String projectId) {
        return jdbc.queryForObject(reportSql, String.class, projectId);
    }

    /** JSON for the details popup, empty when the structure id is unknown. */
    public Optional<String> structure(int id) {
        List<String> rows = jdbc.query(detailSql, (rs, i) -> rs.getString("json"), id);
        return rows.stream().findFirst();
    }

    /** JSON for every structure's popup, keyed by structure id (one query instead of one per click). */
    public Map<Integer, String> allStructures() {
        Map<Integer, String> out = new HashMap<>();
        jdbc.query(detailAllSql, rs -> {
            out.put(rs.getInt("sid"), rs.getString("json"));
        });
        return out;
    }

    private static String load(String path) {
        try (InputStream in = new ClassPathResource(path).getInputStream()) {
            return new String(in.readAllBytes(), StandardCharsets.UTF_8);
        } catch (IOException e) {
            throw new UncheckedIOException("Cannot read " + path, e);
        }
    }
}

