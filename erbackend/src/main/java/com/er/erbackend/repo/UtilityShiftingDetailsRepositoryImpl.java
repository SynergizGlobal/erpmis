package com.er.erbackend.repo;

import java.util.List;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

import com.er.erbackend.DTO.UtilityShiftingDetailsDto;

@Repository
public class UtilityShiftingDetailsRepositoryImpl implements IUtilityShiftingDetailsRepository {

    private static final String DETAILS_SQL = """
            SELECT DISTINCT
                   id                   AS "id",
                   utility_type_fk      AS "utilityType",
                   utility_category_fk  AS "utilityCategory",
                   utility_description  AS "utilityDescription",
                   chainage             AS "impactedChainage",
                   location_name        AS "locationName",
                   shifting_status_fk   AS "status",
                   affected_structures  AS "affectedStructures",
                   requirement_stage_fk AS "requirementStage",
                   to_char(CAST(planned_completion_date AS date), 'YYYY-MM-DD') AS "targetDate"
              FROM dbo.vw_utility_details
             WHERE project_id_fk = ?
             ORDER BY "utilityType", "utilityCategory", "id"
            """;

    private static final RowMapper<UtilityShiftingDetailsDto> ROW_MAPPER = (rs, i) -> new UtilityShiftingDetailsDto(
            rs.getString("id"),
            rs.getString("utilityType"),
            rs.getString("utilityCategory"),
            rs.getString("utilityDescription"),
            rs.getString("impactedChainage"),
            rs.getString("locationName"),
            rs.getString("status"),
            rs.getString("affectedStructures"),
            rs.getString("requirementStage"),
            rs.getString("targetDate"));

    private final JdbcTemplate jdbc;

    public UtilityShiftingDetailsRepositoryImpl(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public List<UtilityShiftingDetailsDto> findByProjectId(String projectId) {
        return jdbc.query(DETAILS_SQL, ROW_MAPPER, projectId);
    }
}
