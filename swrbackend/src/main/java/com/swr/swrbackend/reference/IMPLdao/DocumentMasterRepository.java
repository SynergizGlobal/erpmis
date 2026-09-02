package com.swr.swrbackend.reference.IMPLdao;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.stereotype.Repository;

import com.swr.swrbackend.reference.model.DocumentMaster;

@Repository
public class DocumentMasterRepository {

    @Autowired
    private NamedParameterJdbcTemplate jdbcTemplate;

    private static final RowMapper<DocumentMaster> DOCUMENT_MASTER_ROW_MAPPER = (rs, rowNum) -> {
        DocumentMaster doc = new DocumentMaster();
        doc.setDocumentId(rs.getLong("document_id"));
        doc.setDocumentName(rs.getString("document_name"));
        return doc;
    };

    public List<DocumentMaster> findAll() {
        String sql = "SELECT document_id, document_name FROM documents_master ORDER BY document_id";
        return jdbcTemplate.query(sql, DOCUMENT_MASTER_ROW_MAPPER);
    }

    public DocumentMaster findById(Long documentId) {
        String sql = "SELECT document_id, document_name FROM documents_master WHERE document_id = :documentId";
        MapSqlParameterSource params = new MapSqlParameterSource("documentId", documentId);
        List<DocumentMaster> results = jdbcTemplate.query(sql, params, DOCUMENT_MASTER_ROW_MAPPER);
        if (results.isEmpty()) {
            throw new RuntimeException("Document not found with ID: " + documentId);
        }
        return results.get(0);
    }
    
    public boolean existsByName(String documentName, Long excludeDocumentId) {
        String sql;
        MapSqlParameterSource params = new MapSqlParameterSource("documentName", documentName.trim());

        if (excludeDocumentId != null) {
            sql = "SELECT COUNT(*) FROM documents_master " +
                  "WHERE LOWER(document_name) = LOWER(:documentName) AND document_id != :excludeDocumentId";
            params.addValue("excludeDocumentId", excludeDocumentId);
        } else {
            sql = "SELECT COUNT(*) FROM documents_master WHERE LOWER(document_name) = LOWER(:documentName)";
        }

        Integer count = jdbcTemplate.queryForObject(sql, params, Integer.class);
        return count != null && count > 0;
    }

    public DocumentMaster save(DocumentMaster document) {
        String sql = "INSERT INTO documents_master (document_name) VALUES (:documentName)";
        MapSqlParameterSource params = new MapSqlParameterSource("documentName", document.getDocumentName());
        KeyHolder keyHolder = new GeneratedKeyHolder();
        jdbcTemplate.update(sql, params, keyHolder, new String[]{"document_id"});
        document.setDocumentId(keyHolder.getKey().longValue());
        return document;
    }

    public DocumentMaster update(DocumentMaster document) {
        String sql = "UPDATE documents_master SET document_name = :documentName WHERE document_id = :documentId";
        MapSqlParameterSource params = new MapSqlParameterSource()
                .addValue("documentName", document.getDocumentName())
                .addValue("documentId", document.getDocumentId());
        int rows = jdbcTemplate.update(sql, params);
        if (rows == 0) {
            throw new RuntimeException("Document not found with ID: " + document.getDocumentId());
        }
        return document;
    }

    public boolean deleteById(Long documentId) {
        String sql = "DELETE FROM documents_master WHERE document_id = :documentId";
        MapSqlParameterSource params = new MapSqlParameterSource("documentId", documentId);
        int rows = jdbcTemplate.update(sql, params);
        return rows > 0;
    }
}