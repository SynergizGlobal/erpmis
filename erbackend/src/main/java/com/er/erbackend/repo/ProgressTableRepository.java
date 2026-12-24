package com.er.erbackend.repo;

import java.math.BigDecimal;
import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

import com.er.erbackend.DTO.ProgressTableDtos.ProgressRow;

/**
 * Read-only access for the Progress Table page. One query per level (the SQL constants below), all on the view
 * dbo.vw_progress_table (PostgreSQL). Each query returns the columns id, name, unit, scope, done and tdc.
 */
@Repository
public class ProgressTableRepository implements IProgressTableRepository {

    private static final String TYPE_SQL = """
            SELECT p.structure_type AS "id",
                   p.structure_type AS "name",
                   MAX(str_type_unit) AS "unit",
                   ROUND(CAST(SUM(str_type_scope) AS numeric), 2) AS "scope",
                   ROUND(CAST(COALESCE(SUM(str_type_progress), 0) AS numeric), 2) AS "done",
                   to_char(CASE WHEN SUM(str_type_scope) > 0
                               AND ROUND(CAST(COALESCE(SUM(str_type_progress), 0) AS numeric), 2) >= ROUND(CAST(SUM(str_type_scope) AS numeric), 2)
                               AND MAX(actual_finish) IS NOT NULL
                          THEN MAX(actual_finish)
                          ELSE MAX(CAST(expected_finish AS date)) END, 'YYYY-MM-DD') AS "tdc"
              FROM dbo.vw_progress_table p
              LEFT JOIN dbo.structure_type st ON st.structure_type = p.structure_type
             WHERE project_id = ?
             GROUP BY p.structure_type, st.display_order
             ORDER BY st.display_order NULLS LAST, p.structure_type
            """;

    private static final String STRUCTURE_SQL = """
            SELECT structure AS "id",
                   structure AS "name",
                   MAX(str_unit) AS "unit",
                   ROUND(CAST(SUM(str_scope) AS numeric), 2) AS "scope",
                   ROUND(CAST(COALESCE(SUM(str_progress), 0) AS numeric), 2) AS "done",
                   to_char(CASE WHEN SUM(str_scope) > 0
                               AND ROUND(CAST(COALESCE(SUM(str_progress), 0) AS numeric), 2) >= ROUND(CAST(SUM(str_scope) AS numeric), 2)
                               AND MAX(actual_finish) IS NOT NULL
                          THEN MAX(actual_finish)
                          ELSE MAX(CAST(expected_finish AS date)) END, 'YYYY-MM-DD') AS "tdc"
              FROM dbo.vw_progress_table
             WHERE project_id = ?
               AND structure_type = ?
             GROUP BY structure
             ORDER BY MAX(CAST(expected_finish AS date)) NULLS LAST, MIN(activity_id)
            """;

    private static final String COMPONENT_SQL = """
            SELECT component AS "id",
                   component AS "name",
                   MAX(str_unit) AS "unit",
                   ROUND(CAST(SUM(comp_scope) AS numeric), 2) AS "scope",
                   ROUND(CAST(COALESCE(SUM(comp_progress), 0) AS numeric), 2) AS "done",
                   to_char(CASE WHEN SUM(comp_scope) > 0
                               AND ROUND(CAST(COALESCE(SUM(comp_progress), 0) AS numeric), 2) >= ROUND(CAST(SUM(comp_scope) AS numeric), 2)
                               AND MAX(actual_finish) IS NOT NULL
                          THEN MAX(actual_finish)
                          ELSE MAX(CAST(expected_finish AS date)) END, 'YYYY-MM-DD') AS "tdc"
              FROM dbo.vw_progress_table
             WHERE project_id = ?
               AND structure_type = ?
               AND structure = ?
             GROUP BY component
             ORDER BY MAX(CAST(expected_finish AS date)) NULLS LAST, MIN(activity_id)
            """;

    private static final String ELEMENT_SQL = """
            SELECT component_id AS "id",
                   component_id AS "name",
                   MAX(str_unit) AS "unit",
                   ROUND(CAST(SUM(ele_scope) AS numeric), 2) AS "scope",
                   ROUND(CAST(COALESCE(SUM(ele_progress), 0) AS numeric), 2) AS "done",
                   to_char(CASE WHEN SUM(ele_scope) > 0
                               AND ROUND(CAST(COALESCE(SUM(ele_progress), 0) AS numeric), 2) >= ROUND(CAST(SUM(ele_scope) AS numeric), 2)
                               AND MAX(actual_finish) IS NOT NULL
                          THEN MAX(actual_finish)
                          ELSE MAX(CAST(expected_finish AS date)) END, 'YYYY-MM-DD') AS "tdc"
              FROM dbo.vw_progress_table
             WHERE project_id = ?
               AND structure_type = ?
               AND structure = ?
               AND component = ?
             GROUP BY component_id
             ORDER BY MAX(CAST(expected_finish AS date)) NULLS LAST, MIN(activity_id)
            """;

    private static final String ACTIVITY_SQL = """
            SELECT CAST(activity_id AS text) AS "id",
                   activity_name AS "name",
                   unit AS "unit",
                   ROUND(CAST(scope AS numeric), 2) AS "scope",
                   ROUND(CAST(COALESCE(completed, 0) AS numeric), 2) AS "done",
                   to_char(CASE WHEN scope > 0 AND COALESCE(completed, 0) >= scope AND actual_finish IS NOT NULL
                        THEN actual_finish
                        ELSE CAST(expected_finish AS date) END, 'YYYY-MM-DD') AS "tdc"
              FROM dbo.vw_progress_table
             WHERE project_id = ?
               AND structure_type = ?
               AND structure = ?
               AND component = ?
               AND component_id = ?
             ORDER BY CAST(expected_finish AS date) NULLS LAST, activity_id
            """;

    private static final RowMapper<ProgressRow> ROW = (rs, i) -> {
        BigDecimal scope = rs.getBigDecimal("scope");
        BigDecimal done = rs.getBigDecimal("done");
        return new ProgressRow(rs.getString("id"), rs.getString("name"), rs.getString("unit"),
                scope == null ? null : scope.doubleValue(),
                done == null ? null : done.doubleValue(),
                rs.getString("tdc"));
    };

    private JdbcTemplate jdbc;

    @Autowired
    public void setJdbcTemplate(JdbcTemplate jdbcTemplate) {
        this.jdbc = jdbcTemplate;
    }

    @Override
    public List<ProgressRow> findStructureTypes(String projectId) {
        return jdbc.query(TYPE_SQL, ROW, projectId);
    }

    @Override
    public List<ProgressRow> findStructures(String projectId, String structureType) {
        return jdbc.query(STRUCTURE_SQL, ROW, projectId, structureType);
    }

    @Override
    public List<ProgressRow> findComponents(String projectId, String structureType, String structure) {
        return jdbc.query(COMPONENT_SQL, ROW, projectId, structureType, structure);
    }

    @Override
    public List<ProgressRow> findElements(String projectId, String structureType, String structure, String component) {
        return jdbc.query(ELEMENT_SQL, ROW, projectId, structureType, structure, component);
    }

    @Override
    public List<ProgressRow> findActivities(String projectId, String structureType, String structure, String component, String element) {
        return jdbc.query(ACTIVITY_SQL, ROW, projectId, structureType, structure, component, element);
    }
}