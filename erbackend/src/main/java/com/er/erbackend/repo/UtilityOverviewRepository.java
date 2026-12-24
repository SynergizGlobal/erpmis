package com.er.erbackend.repo;

import java.math.BigDecimal;
import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

import com.er.erbackend.DTO.UtilityOverviewDtos.LengthSummary;
import com.er.erbackend.DTO.UtilityOverviewDtos.UtilityRow;

/**
 * Read-only access for the Utility Shifting Overview page (PostgreSQL). Needs the views dbo.vw_us_lengthsummary,
 * dbo.vw_us_coordinates and dbo.vw_utility_details.
 */
@Repository
public class UtilityOverviewRepository implements IUtilityOverviewRepository {

    private static final String SUMMARY_SQL = """
            SELECT COALESCE(SUM(length_completed), 0)     AS "lengthCompleted",
                   COALESCE(SUM(length_not_completed), 0) AS "lengthNotCompleted"
              FROM dbo.vw_us_lengthsummary
             WHERE project_id_fk = ?
            """;

    private static final String UTILITIES_SQL = """
            WITH positions AS MATERIALIZED (
                SELECT utility_shifting_id,
                       MIN(chainage) AS from_chainage,
                       (array_agg(latitude  ORDER BY points))[1]      AS lat1,
                       (array_agg(longitude ORDER BY points))[1]      AS lng1,
                       (array_agg(latitude  ORDER BY points DESC))[1] AS lat2,
                       (array_agg(longitude ORDER BY points DESC))[1] AS lng2
                  FROM dbo.vw_us_coordinates
                 WHERE project_id_fk = ?
                   AND latitude IS NOT NULL
                   AND longitude IS NOT NULL
                 GROUP BY utility_shifting_id
            ),
            details AS MATERIALIZED (
                SELECT DISTINCT id, utility_shifting_id, utility_type_fk, utility_category_fk, utility_description,
                       chainage, location_name, affected_structures, shifting_status_fk
                  FROM dbo.vw_utility_details
                 WHERE project_id_fk = ?
            )
            SELECT d.id                  AS "id",
                   CAST(p.lat1 AS double precision) AS "lat1",
                   CAST(p.lng1 AS double precision) AS "lng1",
                   CAST(p.lat2 AS double precision) AS "lat2",
                   CAST(p.lng2 AS double precision) AS "lng2",
                   d.utility_type_fk     AS "utilityType",
                   d.utility_category_fk AS "utilityCategory",
                   d.utility_description AS "utilityDescription",
                   d.chainage            AS "impactedChainage",
                   d.location_name       AS "locationName",
                   d.affected_structures AS "affectedStructures",
                   d.shifting_status_fk  AS "status"
              FROM details d
              LEFT JOIN positions p ON p.utility_shifting_id = d.utility_shifting_id
             ORDER BY p.from_chainage, d.id
            """;

    private static final RowMapper<LengthSummary> SUMMARY_ROW = (rs, i) -> {
        BigDecimal done = rs.getBigDecimal("lengthCompleted");
        BigDecimal notDone = rs.getBigDecimal("lengthNotCompleted");
        return new LengthSummary(done == null ? 0d : done.doubleValue(), notDone == null ? 0d : notDone.doubleValue());
    };

    private static final RowMapper<UtilityRow> UTILITY_ROW = (rs, i) -> new UtilityRow(
            rs.getString("id"),
            rs.getObject("lat1", Double.class),
            rs.getObject("lng1", Double.class),
            rs.getObject("lat2", Double.class),
            rs.getObject("lng2", Double.class),
            rs.getString("utilityType"),
            rs.getString("utilityCategory"),
            rs.getString("utilityDescription"),
            rs.getString("impactedChainage"),
            rs.getString("locationName"),
            rs.getString("affectedStructures"),
            rs.getString("status"));

    private JdbcTemplate jdbc;

    @Autowired
    public void setJdbcTemplate(JdbcTemplate jdbcTemplate) {
        this.jdbc = jdbcTemplate;
    }

    @Override
    public LengthSummary findSummary(String projectId) {
        return jdbc.queryForObject(SUMMARY_SQL, SUMMARY_ROW, projectId);
    }

    @Override
    public List<UtilityRow> findUtilities(String projectId) {
        return jdbc.query(UTILITIES_SQL, UTILITY_ROW, projectId, projectId);
    }
}
