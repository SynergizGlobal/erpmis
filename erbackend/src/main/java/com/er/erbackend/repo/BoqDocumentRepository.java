package com.er.erbackend.repo;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public class BoqDocumentRepository {

    public record Doc(long id, String fileId, String projectId, String contractId, String typeName,
                      String fileName, String extractionStatus, String extractionError, String extractionNote) {}

    private static final String SELECT_DOC = """
            SELECT d.id, d.file_id, d.project_id, d.contract_id, t.type_name AS type_name, d.file_name,
                   d.extraction_status, d.extraction_error, d.extraction_note
              FROM boq_contract_document d
              LEFT JOIN boq_document_type t ON t.id = d.document_type_id
            """;

    private final JdbcTemplate jdbc;

    public BoqDocumentRepository(JdbcTemplate jdbc) { this.jdbc = jdbc; }

    public Optional<Doc> findById(long id) {
        List<Doc> rows = jdbc.query(SELECT_DOC + " WHERE d.id = ?", (rs, i) -> new Doc(
                rs.getLong("id"), rs.getString("file_id"), rs.getString("project_id"), rs.getString("contract_id"),
                rs.getString("type_name"), rs.getString("file_name"), rs.getString("extraction_status"),
                rs.getString("extraction_error"), rs.getString("extraction_note")), id);
        return rows.stream().findFirst();
    }

    public boolean tryStart(long id, boolean force) {
        // CHANGED: Using 'PROCESSING'
        String guard = force ? "" : " AND (extraction_status IS NULL OR extraction_status = 'FAILED' OR extraction_status = 'PENDING')";
        int n = jdbc.update("""
                UPDATE boq_contract_document
                   SET extraction_status = 'PROCESSING', extraction_error = NULL
                 WHERE id = ? AND COALESCE(extraction_status, '') <> 'PROCESSING'
                """ + guard, id);
        return n == 1;
    }

    public void markExtracted(long id, String note) {
        // CHANGED: Using 'COMPLETED'
        jdbc.update("UPDATE boq_contract_document SET extraction_status = 'COMPLETED', extraction_error = NULL, "
                + "extraction_note = ?, extracted_on = now() WHERE id = ?", note, id);
    }

    public void markFailed(long id, String error) {
        String msg = error == null ? "unknown error" : error.substring(0, Math.min(error.length(), 2000));
        jdbc.update("UPDATE boq_contract_document SET extraction_status = 'FAILED', extraction_error = ? WHERE id = ?",
                msg, id);
    }

    public void markApproved(long id, String user) {
        jdbc.update("UPDATE boq_contract_document SET extraction_status = 'COMPLETED', approved_on = now(), "
                + "approved_by = ? WHERE id = ?", user, id);
    }

    public int failStaleJobs() {
        // CHANGED: Resetting 'PROCESSING' to 'FAILED' on startup
        return jdbc.update("UPDATE boq_contract_document SET extraction_status = 'FAILED', "
                + "extraction_error = 'Interrupted by server restart' WHERE extraction_status = 'PROCESSING'");
    }
}