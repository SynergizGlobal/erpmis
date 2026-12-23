package com.er.erbackend.repo;

import java.util.Arrays;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class ProgressTableRepository {

    private static final String TYPE_SQL = """
            SELECT structure_type AS "id",
                   structure_type AS "name",
                   MAX(str_type_unit) AS "unit",
                   ROUND(CAST(SUM(str_type_scope) AS numeric), 2) AS "scope",
                   ROUND(CAST(COALESCE(SUM(str_type_progress), 0) AS numeric), 2) AS "done",
                   to_char(CASE WHEN SUM(str_type_scope) > 0
                               AND ROUND(CAST(COALESCE(SUM(str_type_progress), 0) AS numeric), 2) >= ROUND(CAST(SUM(str_type_scope) AS numeric), 2)
                               AND MAX(actual_finish) IS NOT NULL
                          THEN MAX(actual_finish)
                          ELSE MAX(CAST(expected_finish AS date)) END, 'YYYY-MM-DD') AS "tdc"
              FROM dbo.vw_progress_table
             WHERE project_id = ?
             GROUP BY structure_type
                         ORDER BY MAX(CAST(expected_finish AS date)) NULLS LAST, MIN(activity_id)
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

    private static final long TTL_MS = 3 * 60 * 1000;
    private static final int MAX_ENTRIES = 1000;

    private record Entry(long at, List<Map<String, Object>> rows) {}

    private final Map<String, Entry> cache = new ConcurrentHashMap<>();
    private final JdbcTemplate jdbc;

    public ProgressTableRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    private List<Map<String, Object>> cached(String sql, Object... args) {
        if (cache.size() > MAX_ENTRIES) cache.clear();
        String key = sql.hashCode() + Arrays.toString(args);
        long now = System.currentTimeMillis();
        return cache.compute(key, (k, e) -> (e != null && now - e.at() < TTL_MS)
                ? e
                : new Entry(now, Collections.unmodifiableList(jdbc.queryForList(sql, args)))).rows();
    }

    public void clearCache() {
        cache.clear();
    }

    public List<Map<String, Object>> findStructureTypes(String projectId) {
        return cached(TYPE_SQL, projectId);
    }

    public List<Map<String, Object>> findStructures(String projectId, String structureType) {
        return cached(STRUCTURE_SQL, projectId, structureType);
    }

    public List<Map<String, Object>> findComponents(String projectId, String structureType, String structure) {
        return cached(COMPONENT_SQL, projectId, structureType, structure);
    }

    public List<Map<String, Object>> findElements(String projectId, String structureType, String structure, String component) {
        return cached(ELEMENT_SQL, projectId, structureType, structure, component);
    }

    public List<Map<String, Object>> findActivities(String projectId, String structureType, String structure, String component, String element) {
        return cached(ACTIVITY_SQL, projectId, structureType, structure, component, element);
    }
}