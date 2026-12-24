package com.er.erbackend.repo;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

import com.er.erbackend.DTO.TimelineScheduleDtos.TimelineLevel;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;

/**
 * Read-only access for the Timeline Schedule page. One query (TIMELINE_SQL below) returns the finished JSON text for one
 * level of the hierarchy (contracts, structure types, structures, components, elements, activities); it is read into
 * the TimelineLevel DTO. Needs PostgreSQL and the views dbo.activities_view, dbo.contract_details and the tables dbo.project and dbo.structure_type.
 */
@Repository
public class TimelineScheduleRepository implements ITimelineScheduleRepository {

    private NamedParameterJdbcTemplate namedJdbc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    public void setJdbcTemplate(JdbcTemplate jdbcTemplate) {
        this.namedJdbc = new NamedParameterJdbcTemplate(jdbcTemplate);
    }

    /** @param path md5 ids of the levels already opened (0 to 5 entries, outermost first). */
    @Override
    public TimelineLevel getTimelineLevel(String projectId, List<String> path) {
        MapSqlParameterSource params = new MapSqlParameterSource()
                .addValue("projectId", projectId)
                .addValue("level", path.size());
        for (int i = 0; i < 5; i++) {
            params.addValue("p" + (i + 1), i < path.size() ? path.get(i) : null);
        }
        String json = namedJdbc.queryForObject(TIMELINE_SQL, params, String.class);
        try {
            return objectMapper.readValue(json, TimelineLevel.class);
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("Invalid JSON returned by the database", e);
        }
    }

    // Timeline Schedule for ONE project, ONE level (Contract > Structure Type > Structure > Component > Element > Activity).
    // Named parameters: :projectId, :level (0 = contracts ... 5 = activities) and :p1 .. :p5 = md5 of the value chosen at each
    // level already opened (null when not opened). A row id sent to the page is md5(value), so names with / or spaces are safe.
    // start / end = earliest start and latest finish of the activities under the row (expected dates, baseline when missing);
    // pct = weightage weighted progress in %; planned = weightage weighted planned progress today in % (straight line between
    // each activity's baseline start and finish). component_id holds the ELEMENT name (A1, A2 ...).
    private static final String TIMELINE_SQL = """
            WITH p AS (
              SELECT CAST(:projectId AS text) AS project_id, CAST(:level AS int) AS lvl,
                     CAST(:p1 AS text) AS p1, CAST(:p2 AS text) AS p2, CAST(:p3 AS text) AS p3,
                     CAST(:p4 AS text) AS p4, CAST(:p5 AS text) AS p5
            ),
            a AS (
              SELECT x.contract_id AS k0, x.structure_type AS k1, x.structure AS k2, x.component AS k3,
                     x.component_id AS k4,
                     x.activity_name AS k5,
                     COALESCE(x.expected_start, x.baseline_start)   AS s,
                     COALESCE(x.expected_finish, x.baseline_finish) AS f,
                     x.weightage, x.completed, x.scope,
                     CASE
                       WHEN COALESCE(x.baseline_start, x.expected_start) IS NULL OR COALESCE(x.baseline_finish, x.expected_finish) IS NULL THEN 0
                       WHEN CURRENT_DATE >= COALESCE(x.baseline_finish, x.expected_finish)::date THEN 1
                       WHEN CURRENT_DATE <= COALESCE(x.baseline_start, x.expected_start)::date THEN 0
                       ELSE (CURRENT_DATE - COALESCE(x.baseline_start, x.expected_start)::date)::numeric
                            / NULLIF((COALESCE(x.baseline_finish, x.expected_finish)::date - COALESCE(x.baseline_start, x.expected_start)::date), 0)
                     END AS pl
              FROM dbo.activities_view x
              CROSS JOIN p
              WHERE x.project_id = p.project_id
                AND (p.lvl < 1 OR md5(COALESCE(x.contract_id, ''))     = p.p1)
                AND (p.lvl < 2 OR md5(COALESCE(x.structure_type, ''))  = p.p2)
                AND (p.lvl < 3 OR md5(COALESCE(x.structure, ''))       = p.p3)
                AND (p.lvl < 4 OR md5(COALESCE(x.component, ''))       = p.p4)
                AND (p.lvl < 5 OR md5(COALESCE(x.component_id, ''))      = p.p5)
            ),
            contracts AS (
              SELECT cd.contract_id AS key, cd.contract_short_name AS name, cd.contractor_name AS sub,
                     g.s, g.f, COALESCE(g.pct, 0) AS pct, COALESCE(g.planned, 0) AS planned
              FROM dbo.contract_details cd
              CROSS JOIN p
              LEFT JOIN (
                SELECT k0, MIN(s) AS s, MAX(f) AS f,
                       ROUND(LEAST(100, COALESCE(SUM(weightage * COALESCE(completed, 0) / NULLIF(scope, 0)) / NULLIF(SUM(weightage), 0) * 100, 0))::numeric, 2) AS pct,
                       ROUND(LEAST(100, COALESCE(SUM(weightage * pl) / NULLIF(SUM(weightage), 0) * 100, 0))::numeric, 2) AS planned
                FROM a GROUP BY k0
              ) g ON g.k0 = cd.contract_id
              WHERE cd.project_id = p.project_id AND p.lvl = 0
            ),
            groups AS (
              SELECT COALESCE(CASE p.lvl WHEN 1 THEN k1 WHEN 2 THEN k2 WHEN 3 THEN k3 WHEN 4 THEN k4 ELSE k5 END, '') AS key,
                     NULL::text AS sub, MIN(s) AS s, MAX(f) AS f,
                     ROUND(LEAST(100, COALESCE(SUM(weightage * COALESCE(completed, 0) / NULLIF(scope, 0)) / NULLIF(SUM(weightage), 0) * 100, 0))::numeric, 2) AS pct,
                     ROUND(LEAST(100, COALESCE(SUM(weightage * pl) / NULLIF(SUM(weightage), 0) * 100, 0))::numeric, 2) AS planned
              FROM a CROSS JOIN p
              WHERE p.lvl > 0
              GROUP BY 1
            ),
            rows AS (
              SELECT key, COALESCE(NULLIF(name, ''), key) AS name, sub, s, f, pct, planned, 0 AS grp, NULL::numeric AS ord FROM contracts
              UNION ALL
              SELECT g.key, COALESCE(NULLIF(g.key, ''), '(not set)'), g.sub, g.s, g.f, g.pct, g.planned, 1,
                     -- structure types (level 1) follow dbo.structure_type.display_order; types without one come last
                     CASE WHEN (SELECT lvl FROM p) = 1
                          THEN (SELECT CAST(st.display_order AS numeric) FROM dbo.structure_type st
                                WHERE lower(btrim(st.structure_type)) = lower(btrim(g.key)) LIMIT 1)
                     END
              FROM groups g
            ),
            anc AS (
              SELECT 1 AS i, p.p1 AS id,
                     (SELECT contract_short_name FROM dbo.contract_details c WHERE c.project_id = p.project_id AND md5(c.contract_id) = p.p1 LIMIT 1) AS name
              FROM p WHERE p.lvl >= 1
              UNION ALL
              SELECT 2, p.p2, (SELECT CASE WHEN COUNT(*) = 0 THEN NULL ELSE COALESCE(NULLIF(MAX(k1), ''), '(not set)') END FROM a WHERE md5(COALESCE(k1, '')) = p.p2) FROM p WHERE p.lvl >= 2
              UNION ALL
              SELECT 3, p.p3, (SELECT CASE WHEN COUNT(*) = 0 THEN NULL ELSE COALESCE(NULLIF(MAX(k2), ''), '(not set)') END FROM a WHERE md5(COALESCE(k2, '')) = p.p3) FROM p WHERE p.lvl >= 3
              UNION ALL
              SELECT 4, p.p4, (SELECT CASE WHEN COUNT(*) = 0 THEN NULL ELSE COALESCE(NULLIF(MAX(k3), ''), '(not set)') END FROM a WHERE md5(COALESCE(k3, '')) = p.p4) FROM p WHERE p.lvl >= 4
              UNION ALL
              SELECT 5, p.p5, (SELECT CASE WHEN COUNT(*) = 0 THEN NULL ELSE COALESCE(NULLIF(MAX(k4), ''), '(not set)') END FROM a WHERE md5(COALESCE(k4, '')) = p.p5) FROM p WHERE p.lvl >= 5
            )
            SELECT jsonb_build_object(
              'projectName', (SELECT project_name FROM dbo.project WHERE project_id = CAST(:projectId AS text)),
              'ancestors',   COALESCE((SELECT jsonb_agg(jsonb_build_object('id', id, 'name', name) ORDER BY i) FROM anc), '[]'::jsonb),
              'rows',        COALESCE((SELECT jsonb_agg(jsonb_build_object(
                                 'id',    md5(key),
                                 'name',  name,
                                 'sub',   sub,
                                 'start', to_char(s, 'YYYY-MM-DD'),
                                 'end',   to_char(f, 'YYYY-MM-DD'),
                                 'pct',   pct,
                                 'planned', planned) ORDER BY grp, ord NULLS LAST, s NULLS LAST, name) FROM rows), '[]'::jsonb)
            )::text AS json
            """;
}