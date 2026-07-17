package com.swr.swrbackend.repo;


import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

@Repository
public class BridgeTypeRepository {

    @Autowired
    private JdbcTemplate jdbcTemplate;

    /**
     * Extracts the distinct "bridge type" text found inside parentheses in
     * structure_name, for structures of the given structure_type_fk whose
     * name matches at least one of the supplied keyword filters.
     *
     * Mirrors the hand-written query:
     *   SELECT DISTINCT
     *     CASE WHEN structure_name has '(' and ')' THEN substring between them ELSE NULL END
     *   FROM structure
     *   WHERE structure_type_fk = ? AND structure_name LIKE '%kw1%' OR '%kw2%' ...
     *
     * keywords is intentionally per-structure-type, since the bridge type
     * vocabulary differs completely between e.g. Major Bridge and ROB.
     */
   
    public List<Map<String, Object>> findAllBridgeTypes() {
        String sql = "SELECT bridge_type, pier_required, span_required "
                + "FROM bridge_pier_span "
                + "ORDER BY bridge_type";
        return jdbcTemplate.queryForList(sql);
    }
    
    public List<String> findDistinctBridgeTypes(String structureTypeFk, List<String> keywords) {
        if (keywords == null || keywords.isEmpty()) {
            return List.of();
        }

        StringBuilder sql = new StringBuilder(
                "SELECT DISTINCT "
              + "CASE WHEN STRPOS(structure_name, '(') > 0 "
              + " AND STRPOS(structure_name, ')') > STRPOS(structure_name, '(') "
              + "THEN SUBSTRING(structure_name, "
              + " STRPOS(structure_name, '(') + 1, "
              + " STRPOS(structure_name, ')') - STRPOS(structure_name, '(') - 1) "
              + "ELSE NULL END AS bridge_type_raw "
              + "FROM structure "
              + "WHERE structure_type_fk = ? "
              + "AND structure_name IS NOT NULL "
              + "AND ("
        );

        for (int i = 0; i < keywords.size(); i++) {
            if (i > 0) sql.append(" OR ");
            sql.append("structure_name LIKE ?");
        }
        sql.append(")");

        Object[] params = new Object[1 + keywords.size()];
        params[0] = structureTypeFk;
        for (int i = 0; i < keywords.size(); i++) {
            params[i + 1] = "%" + keywords.get(i) + "%";
        }

        List<String> raw = jdbcTemplate.queryForList(sql.toString(), params, String.class);

        // Trim, drop blanks/nulls, dedupe case-insensitively, preserve first-seen casing
        Set<String> seenLower = new LinkedHashSet<>();
        List<String> result = new java.util.ArrayList<>();
        for (String value : raw) {
            if (value == null) continue;
            String trimmed = value.trim();
            if (trimmed.isEmpty()) continue;
            String lower = trimmed.toLowerCase();
            if (seenLower.add(lower)) {
                result.add(trimmed);
            }
        }
        return result;
    }
    /**
     * Distinct span labels actually used historically for a given
     * structure_type_fk + structure_name filter, derived from
     * p6_activities.component (e.g. "Span A1-A2" -> "A1-A2").
     *
     * Mirrors:
     *   SELECT DISTINCT REPLACE(component, 'span', '')
     *   FROM p6_activities p
     *   JOIN structure s ON s.structure_id = p.structure_id_fk
     *   WHERE structure_type_fk = ? AND structure_name LIKE ? AND component LIKE '%span%'
     *
     * Used for reference/migration lookups, not for live span-row generation —
     * span rows are still computed positionally from No. of Piers.
     */
    public List<String> findDistinctSpanLabels(String structureTypeFk, String structureNameLike) {
        String sql = "SELECT DISTINCT REPLACE(LOWER(p.component), 'span', '') AS span_label "
                + "FROM p6_activities p "
                + "INNER JOIN structure s ON s.structure_id = p.structure_id_fk "
                + "WHERE s.structure_type_fk = ? "
                + "AND s.structure_name LIKE ? "
                + "AND p.component LIKE '%span%'";

        List<String> raw = jdbcTemplate.queryForList(sql, String.class, structureTypeFk, "%" + structureNameLike + "%");

        Set<String> seen = new LinkedHashSet<>();
        List<String> result = new java.util.ArrayList<>();
        for (String value : raw) {
            if (value == null) continue;
            String trimmed = value.trim();
            if (trimmed.isEmpty()) continue;
            if (seen.add(trimmed)) {
                result.add(trimmed);
            }
        }
        return result;
    }
}