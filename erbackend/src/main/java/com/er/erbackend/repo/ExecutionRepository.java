package com.er.erbackend.repo;

import com.er.erbackend.DTO.Contract;
import com.er.erbackend.DTO.ExecutionProgress;
import com.er.erbackend.DTO.StripChart;
import com.er.erbackend.DTO.ExtractionDtos.AlignmentView;
import com.er.erbackend.DTO.ExtractionDtos.KpiCard;
import com.er.erbackend.DTO.ExtractionDtos.ScurveView;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.BeanPropertyRowMapper;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.util.Arrays;
import java.util.List;

@Repository
public class ExecutionRepository implements IExecutionRepository {

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Autowired
    private ObjectMapper objectMapper;

    @Override
    public List<ExecutionProgress> getExecutionProgress(String projectId) {

        String sql =
            "SELECT " +
            "project_id, project, projectFromKm, projectToKm, projectSection, " +
            "contract_id, contract_short_name, contract_status, contract, contractor, " +
            "structureType, subStructure, fromKm, toKm, progress, barColor, barLabel, progress_date, status " +
            "FROM vw_project_overview_logic_new WHERE 1=1 ";

        Object[] params = new Object[]{};
        if (projectId != null && !projectId.isEmpty()) {
            sql += " AND project_id = ? ";
            params = new Object[]{projectId};
        }

        sql +=
            " ORDER BY CASE " +
            " WHEN structureType = 'Land Acquisition - Core' THEN 1 " +
            " WHEN structureType = 'Land Acquisition - Non Core' THEN 2 " +
            " WHEN structureType = 'Utility Shifting - Contractor' THEN 3 " +
            " WHEN structureType = 'Earthwork' THEN 4 " +
            " WHEN structureType = 'Blanketing' THEN 5 " +
            " WHEN structureType = 'Major Bridge' THEN 6 " +
            " WHEN structureType = 'Minor Bridge' THEN 7 " +
            " WHEN structureType = 'Important Bridges' THEN 8 " +
            " WHEN structureType = 'Viaduct' THEN 9 " +
            " WHEN structureType = 'Flyover' THEN 10 " +
            " WHEN structureType = 'ROB' THEN 11 " +
            " WHEN structureType = 'RUB' THEN 12 " +
            " WHEN structureType = 'Pipe Culverts' THEN 13 " +
            " WHEN structureType = 'Tunnel' THEN 14 " +
            " WHEN structureType = 'Station Work' THEN 15 " +
            " WHEN structureType = 'Railway Yard' THEN 16 " +
            " WHEN structureType = 'Track work' THEN 17 " +
            " WHEN structureType = 'OHE - Electrification' THEN 18 " +
            " WHEN structureType = 'OHE - Electrical Utilities' THEN 19 " +
            " WHEN structureType = 'Signalling - Cabling' THEN 20 " +
            " WHEN structureType = 'Signalling - Wayside' THEN 21 " +
            " WHEN structureType = 'Telecom - Cabling' THEN 22 " +
            " WHEN structureType = 'Telecom - Wayside' THEN 23 " +
            " ELSE 999 END, subStructure, fromKm";

        return jdbcTemplate.query(sql, params, (rs, rowNum) -> new ExecutionProgress(
            rs.getString("project"),
            rs.getDouble("projectFromKm"),
            rs.getDouble("projectToKm"),
            rs.getString("contract"),
            rs.getString("contract_id"),
            rs.getString("contract_short_name"),
            rs.getString("contractor"),
            rs.getString("subStructure"),
            rs.getDouble("fromKm"),
            rs.getDouble("toKm"),
            rs.getString("status"),
            rs.getObject("progress") != null ? rs.getDouble("progress") * 100 : 0,
            rs.getString("barColor"),
            rs.getString("barLabel"),
            rs.getString("structureType"),
            rs.getString("progress_date"),
            rs.getString("contract_short_name"),
            rs.getString("projectSection")
        ));
    }


    @Override
    public String getProjectName(String projectId) {
        String sql = "SELECT project_name FROM project WHERE project_id = ?";
        try {
            return jdbcTemplate.queryForObject(sql, new Object[]{projectId}, String.class);
        } catch (Exception e) {
            e.printStackTrace();
            return null;
        }
    }

    @Override
    public String getContractName(String contractId) {
        String sql = "SELECT contract_short_name as contract_name FROM contract WHERE contract_id = ?";
        try {
            return jdbcTemplate.queryForObject(sql, new Object[]{contractId}, String.class);
        } catch (Exception e) {
            e.printStackTrace();
            return null;
        }
    }


	@Override
	public List<ExecutionProgress> getContractsList(String projectId) throws Exception {
		List<ExecutionProgress> objsList = null;
		String sql = "SELECT contract_short_name as contract_name,contract_id FROM contract WHERE project_id_fk = ?";
        try {
			objsList = jdbcTemplate.query( sql,new Object[]{projectId}, new BeanPropertyRowMapper<ExecutionProgress>(ExecutionProgress.class));
			
		}catch(Exception e){ 
			throw new Exception(e);
		}
		return objsList;
	}


	@Override
	public String getContractorName(String contractId) {
        String sql = "select contractor_name from contract c left join contractor c1 on c1.contractor_id=c.contractor_id_fk WHERE c.contract_id = ?";
        try {
            return jdbcTemplate.queryForObject(sql, new Object[]{contractId}, String.class);
        } catch (Exception e) {
            e.printStackTrace();
            return null;
        }
	}


	@Override
	public List<StripChart> getSitePhotosDisplay(String projectId) {

		  String sql = "SELECT * FROM dbo.fn_site_photos_display(?)";

	    return jdbcTemplate.query(
	            sql,
	            new Object[]{projectId},
	            (rs, rowNum) -> {

	            	StripChart obj = new StripChart();
	            	
	            	obj.setCreated_date(
	                        rs.getString("created_date"));

	                obj.setSection(
	                        rs.getString("section"));

	                obj.setStructure_type(
	                        rs.getString("structure_type"));

	                obj.setStructure(
	                        rs.getString("structure"));

	                obj.setStrip_chart_component(rs.getString("component_fk"));

	                obj.setStrip_chart_component_id(
	                        rs.getString("component_id_fk"));

	                obj.setPhotos_count(
	                        rs.getInt("photos_count"));
	                
	                obj.setActivity_name(
	                        rs.getString("activity_name"));

	                obj.setRfi_description(
	                        rs.getString("rfi_description"));	                

	                String photos =
	                        rs.getString("photos");

	                if (photos != null && !photos.trim().isEmpty()) {

	                    List<String> imageList = Arrays.stream(photos.split(","))
	                            .map(String::trim)
	                            .filter(p -> !p.isEmpty())
	                            .toList();

	                    obj.setPhotos(imageList);
	                }

	                return obj;
	            }
	    );
	}

    /* ================= Execution Overview page =================
     * Each query takes the project id as its only parameter and returns ONE column (json) holding the finished JSON,
     * which is read into the DTOs of ExecutionOverviewDtos. Needs PostgreSQL and the views dbo.activities_view,
     * dbo.vw_map and dbo.vw_work_scurve_data. */

    @Override
    public List<KpiCard> getExecutionKpi(String projectId) {
        return readJson(jdbcTemplate.queryForObject(KPI_SQL, String.class, projectId), new TypeReference<List<KpiCard>>() {});
    }

    @Override
    public ScurveView getExecutionScurve(String projectId) {
        return readJson(jdbcTemplate.queryForObject(SCURVE_SQL, String.class, projectId), new TypeReference<ScurveView>() {});
    }

    @Override
    public AlignmentView getExecutionAlignment(String projectId) {
        return readJson(jdbcTemplate.queryForObject(MAP_SQL, String.class, projectId), new TypeReference<AlignmentView>() {});
    }

    private <T> T readJson(String json, TypeReference<T> type) {
        try {
            return objectMapper.readValue(json, type);
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("Invalid JSON returned by the database", e);
        }
    }

    // KPI cards for ONE project. Physical Progress: weightage weighted completed / scope in %;
    // Formation (CuM): Earthwork + Blanketing completed and scope; bridges: Completed > 97 %, In Progress 0..97 %, Total = structures.
    private static final String KPI_SQL = """
            WITH act AS (
              SELECT a.*,
                     a.weightage::numeric
                       / NULLIF(SUM(a.weightage) OVER (PARTITION BY a.project_id, a.structure_type, a.structure), 0) AS structure_per
              FROM dbo.activities_view a
              WHERE a.project_id = ?
            ),
            bridge AS (
              SELECT structure_type, structure, contract_id,
                     SUM(COALESCE(structure_per, 0) * COALESCE(completed, 0) * 100.0 / NULLIF(scope, 0)) AS progress
              FROM act
              WHERE structure_type IN ('Minor Bridge', 'RUB', 'ROB', 'Major Bridge')
              GROUP BY structure_type, structure, contract_id
            ),
            cards AS (
              SELECT 1 AS sort_no,
                     'Physical Progress'::text AS structure_type,
                     ROUND((SUM(weightage * COALESCE(completed, 0) / NULLIF(scope, 0))
                            / NULLIF(SUM(weightage), 0) * 100)::numeric, 0) AS completed,
                     NULL::numeric AS scope,
                     NULL::bigint  AS completed_nos,
                     NULL::bigint  AS in_progress_nos,
                     NULL::bigint  AS total_nos
              FROM act
              HAVING COUNT(*) > 0
              UNION ALL
              SELECT 2, 'Formation (CuM)',
                     SUM(COALESCE(completed, 0)), SUM(scope), NULL, NULL, NULL
              FROM act
              WHERE structure_type IN ('Earthwork', 'Blanketing')
                AND unit = 'Cum'
              HAVING COUNT(*) > 0
              UNION ALL
              SELECT CASE structure_type WHEN 'Minor Bridge' THEN 3 WHEN 'RUB' THEN 4 WHEN 'ROB' THEN 5 ELSE 6 END,
                     CASE structure_type WHEN 'Minor Bridge' THEN 'MINOR BRIDGES (Nos)'
                                         WHEN 'RUB'          THEN 'RUB (Nos)'
                                         WHEN 'ROB'          THEN 'ROB (Nos)'
                                         ELSE                     'MAJOR BRIDGES (Nos)' END,
                     NULL, NULL,
                     COUNT(*) FILTER (WHERE progress > 97),
                     COUNT(*) FILTER (WHERE progress > 0 AND progress <= 97),
                     COUNT(*)
              FROM bridge
              GROUP BY structure_type
            )
            SELECT COALESCE(jsonb_agg(jsonb_build_object(
                     'structure_type',  structure_type,
                     'Completed',       completed,
                     'Scope',           scope,
                     'Completed_Nos',   completed_nos,
                     'In_Progress_Nos', in_progress_nos,
                     'Total_Nos',       total_nos) ORDER BY sort_no), '[]'::jsonb)::text AS json
            FROM cards
            """;

    // Construction Progress chart: monthly increments (fraction) summed to cumulative %, a label every 4 months.
    // Actual rows are moved back one month, as on the live chart; actual stops at the latest month with progress.
    private static final String SCURVE_SQL = """
            WITH src AS (
              SELECT date_trunc('month', CASE WHEN month::text ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}' THEN substring(month::text from 1 for 10)::date END
                                        - CASE WHEN lower(category) = 'actual' THEN interval '1 month' ELSE interval '0' END)::date AS mon,
                     lower(category) AS cat,
                     work_per
              FROM dbo.vw_work_scurve_data
              WHERE project_id = ?
            ),
            m AS (
              SELECT mon, cat, SUM(work_per) * 100 AS pct
              FROM src
              WHERE mon IS NOT NULL AND cat IN ('actual', 'baseline')
              GROUP BY 1, 2
            ),
            bounds AS (
              SELECT min(mon) AS s, max(mon) AS e FROM src WHERE mon IS NOT NULL
            ),
            months AS (
              SELECT g::date AS mon,
                     (row_number() OVER (ORDER BY g) - 1)::int AS idx
              FROM bounds, generate_series(bounds.s, bounds.e, interval '1 month') AS g
            ),
            cum AS (
              SELECT mo.idx, mo.mon, c.cat,
                     SUM(COALESCE(m.pct, 0)) OVER (PARTITION BY c.cat ORDER BY mo.idx) AS cum_pct
              FROM months mo
              CROSS JOIN (VALUES ('actual'), ('baseline')) AS c(cat)
              LEFT JOIN m ON m.mon = mo.mon AND m.cat = c.cat
            ),
            last_actual AS (
              SELECT COALESCE(max(mo.idx), -1) AS idx
              FROM months mo JOIN m ON m.mon = mo.mon AND m.cat = 'actual'
            )
            SELECT jsonb_build_object(
              'labels',
                COALESCE((SELECT jsonb_agg(to_char(b.s + (4 * i) * interval '1 month', 'Mon YY') ORDER BY i)
                          FROM bounds b, generate_series(0, ((SELECT count(*) FROM months) - 1) / 4) AS i
                          WHERE b.s IS NOT NULL), '[]'::jsonb),
              'baseline',
                COALESCE((SELECT jsonb_agg(jsonb_build_array(round(c.idx / 4.0, 2), LEAST(100, round(c.cum_pct::numeric, 2)), to_char(c.mon, 'Mon YY')) ORDER BY c.idx)
                          FROM cum c WHERE c.cat = 'baseline'), '[]'::jsonb),
              'actual',
                COALESCE((SELECT jsonb_agg(jsonb_build_array(round(c.idx / 4.0, 2), LEAST(100, round(c.cum_pct::numeric, 2)), to_char(c.mon, 'Mon YY')) ORDER BY c.idx)
                          FROM cum c, last_actual la WHERE c.cat = 'actual' AND c.idx <= la.idx), '[]'::jsonb)
            )::text AS json
            """;

    // Locationwise Progress map: Earthwork / Blanketing one point per chainage (CuM), bridges one point per bridge
    // (progress = weightage weighted progress, the same rule as the bridge cards in KPI_SQL).
    private static final String MAP_SQL = """
            WITH src AS (
              SELECT DISTINCT ON (activity_id) *
              FROM dbo.vw_map
              WHERE project_id = ?
                AND latitude IS NOT NULL
                AND longitude IS NOT NULL
                AND structure_type IN ('Earthwork', 'Blanketing', 'Major Bridge', 'Minor Bridge', 'ROB', 'RUB')
              ORDER BY activity_id,
                       COALESCE(category = CASE WHEN structure_type IN ('Earthwork', 'Blanketing')
                                                THEN 'Component' ELSE 'Structure' END, false) DESC
            ),
            formation AS (
              SELECT structure_type, structure, structure_id_fk AS structure_id, chainage,
                     AVG(latitude) AS lat, AVG(longitude) AS lng, MAX(unit) AS unit,
                     SUM(scope) AS scope, SUM(COALESCE(completed, 0)) AS completed
              FROM src
              WHERE structure_type IN ('Earthwork', 'Blanketing')
              GROUP BY structure_type, structure, structure_id_fk, chainage
            ),
            w AS (
              SELECT s.*,
                     s.weightage::numeric
                       / NULLIF(SUM(s.weightage) OVER (PARTITION BY s.structure_type, s.structure), 0) AS structure_per
              FROM src s
              WHERE s.structure_type IN ('Major Bridge', 'Minor Bridge', 'ROB', 'RUB')
            ),
            bridge AS (
              SELECT structure_type, structure, structure_id_fk AS structure_id, MIN(chainage) AS chainage,
                     AVG(latitude) AS lat, AVG(longitude) AS lng,
                     LEAST(100, COALESCE(SUM(COALESCE(structure_per, 0) * COALESCE(completed, 0) * 100.0 / NULLIF(scope, 0)), 0)) AS progress
              FROM w
              GROUP BY structure_type, structure, structure_id_fk
            ),
            pts AS (
              SELECT structure_type, structure, structure_id, chainage, lat, lng, unit, scope, completed,
                     CASE WHEN scope > 0 THEN LEAST(100, completed * 100.0 / scope) ELSE 0 END AS progress
              FROM formation
              UNION ALL
              SELECT structure_type, structure, structure_id, chainage, lat, lng,
                     NULL::varchar, NULL::numeric, NULL::numeric, progress
              FROM bridge
            )
            SELECT jsonb_build_object('points', COALESCE(jsonb_agg(jsonb_build_object(
                     'structure_type', structure_type,
                     'structure',      structure,
                     'structure_id',   structure_id,
                     'chainage',       chainage,
                     'lat',            round(lat, 6),
                     'lng',            round(lng, 6),
                     'unit',           unit,
                     'scope',          round(scope, 2),
                     'completed',      round(completed, 2),
                     'progress',       round(progress, 2)) ORDER BY chainage, structure_type), '[]'::jsonb))::text AS json
            FROM pts
            """;
}