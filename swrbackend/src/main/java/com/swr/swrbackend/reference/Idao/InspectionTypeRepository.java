package com.swr.swrbackend.reference.Idao;

import java.sql.PreparedStatement;
import java.sql.Statement;
import java.util.List;
import java.util.Optional;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.stereotype.Repository;

import com.swr.swrbackend.reference.model.InspectionType;

@Repository
public class InspectionTypeRepository {
 
    private final JdbcTemplate jdbcTemplate;
 
    public InspectionTypeRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }
 
    // ─────────────────────────────────────────────
    //  Row Mapper
    // ─────────────────────────────────────────────
 
    private final RowMapper<InspectionType> rowMapper = (rs, rowNum) -> {
        InspectionType it = new InspectionType();
        it.setInspTypeId(rs.getLong("Insp_type_id"));
        it.setType(rs.getString("Type"));
        return it;
    };
 
    // ─────────────────────────────────────────────
    //  CRUD
    // ─────────────────────────────────────────────
 
    /** Fetch all inspection types ordered by name */
    public List<InspectionType> findAll() {
        return jdbcTemplate.query(
                "SELECT Insp_type_id, Type FROM Inspection_type ORDER BY Type",
                rowMapper);
    }
 
    /** Fetch a single record by PK */
    public Optional<InspectionType> findById(Long id) {
        List<InspectionType> result = jdbcTemplate.query(
                "SELECT Insp_type_id, Type FROM Inspection_type WHERE Insp_type_id = ?",
                rowMapper, id);
        return result.stream().findFirst();
    }
 
    /** Insert – returns the MS SQL IDENTITY-generated PK */
    public Long save(InspectionType inspectionType) {
        String sql = "INSERT INTO Inspection_type (Type) VALUES (?)";
        KeyHolder keyHolder = new GeneratedKeyHolder();
        jdbcTemplate.update(con -> {
            PreparedStatement ps = con.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS);
            ps.setString(1, inspectionType.getType());
            return ps;
        }, keyHolder);
        Number key = keyHolder.getKey();
        return key != null ? key.longValue() : null;
    }
 
    /** Update the Type column for an existing record */
    public int update(InspectionType inspectionType) {
        return jdbcTemplate.update(
                "UPDATE Inspection_type SET Type = ? WHERE Insp_type_id = ?",
                inspectionType.getType(),
                inspectionType.getInspTypeId());
    }
 
    /** Delete by PK */
    public int deleteById(Long id) {
        return jdbcTemplate.update(
                "DELETE FROM Inspection_type WHERE Insp_type_id = ?", id);
    }
 
    /** Check for duplicate type name (case-insensitive) – optional guard */
    public boolean existsByType(String type, Long excludeId) {
        String sql = excludeId == null
                ? "SELECT COUNT(1) FROM Inspection_type WHERE LOWER(Type) = LOWER(?)"
                : "SELECT COUNT(1) FROM Inspection_type WHERE LOWER(Type) = LOWER(?) AND Insp_type_id <> ?";
        Integer count = excludeId == null
                ? jdbcTemplate.queryForObject(sql, Integer.class, type)
                : jdbcTemplate.queryForObject(sql, Integer.class, type, excludeId);
        return count != null && count > 0;
    }
}