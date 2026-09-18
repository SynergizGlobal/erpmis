package com.swr.swrbackend.reference.IMPLdao;

import java.sql.Types;
import java.util.Optional;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

import com.swr.swrbackend.reference.model.QualityTestMasterValues;

@Repository
public class QualityTestMasterRepository {
    private final NamedParameterJdbcTemplate jdbc;

    public QualityTestMasterRepository(JdbcTemplate jdbcTemplate) {
        this.jdbc = new NamedParameterJdbcTemplate(jdbcTemplate);
    }

    public record Material(String code, String name) {
    }

    public Optional<Material> findMaterial(String code) {
        return jdbc.query("""
                SELECT material_code, material_name FROM dbo.material_master
                WHERE material_code = :materialCode
                """, new MapSqlParameterSource("materialCode", code),
                (rs, row) -> new Material(rs.getString("material_code"), rs.getString("material_name")))
                .stream().findFirst();
    }

    public boolean activeExists(String code, String testName) {
        Boolean exists = jdbc.queryForObject("""
                SELECT EXISTS (
                    SELECT 1 FROM dbo.quality_test_master
                    WHERE material_code = :materialCode
                      AND LOWER(BTRIM(test_name)) = LOWER(BTRIM(:testName))
                      AND active = TRUE
                )
                """, new MapSqlParameterSource("materialCode", code).addValue("testName", testName), Boolean.class);
        return Boolean.TRUE.equals(exists);
    }

    public Long insert(QualityTestMasterValues value) {
        MapSqlParameterSource params = new MapSqlParameterSource()
                .addValue("materialCode", value.materialCode(), Types.VARCHAR)
                .addValue("materialGroup", value.materialGroup(), Types.VARCHAR)
                .addValue("testName", value.testName(), Types.VARCHAR)
                .addValue("testMethodStandard", value.testMethodStandard(), Types.VARCHAR)
                .addValue("acceptanceCriteria", value.acceptanceCriteria(), Types.VARCHAR)
                .addValue("frequencyBasis", value.frequencyBasis(), Types.VARCHAR)
                .addValue("frequencyQuantity", value.frequencyQuantity(), Types.NUMERIC)
                .addValue("frequencyUnit", value.frequencyUnit(), Types.VARCHAR)
                .addValue("periodDays", value.periodDays(), Types.INTEGER)
                .addValue("mandatoryAttachments", value.mandatoryAttachments(), Types.VARCHAR)
                .addValue("active", value.active(), Types.BOOLEAN);
        return jdbc.queryForObject("""
                INSERT INTO dbo.quality_test_master (
                    material_code, material_group, test_name, test_method_standard,
                    acceptance_criteria, frequency_basis, frequency_quantity,
                    frequency_unit, period_days, mandatory_attachments, active
                ) VALUES (
                    :materialCode, :materialGroup, :testName, :testMethodStandard,
                    :acceptanceCriteria, :frequencyBasis, :frequencyQuantity,
                    :frequencyUnit, :periodDays, :mandatoryAttachments, :active
                ) RETURNING id
                """, params, Long.class);
    }
}
