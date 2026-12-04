-- Shared part of the Structure-Wise Exception Report queries (read-only, schema dbo).
-- report.sql and detail.sql are appended to this file by ExceptionReportRepository.
-- Chainages are in metres. Earthwork values are shown in km, bridges / stations in metres.
WITH
-- Land acquired per structure (vw_structure_la_chainage_mapping, one row per land parcel)
land AS (
  SELECT structure_id,
         min(structure_from_ch) AS from_ch,
         max(structure_to_ch)   AS to_ch,
         COALESCE(sum(overlap_length) FILTER (WHERE land_status = 'Acquired'), 0) AS acquired_m
  FROM dbo.vw_structure_la_chainage_mapping
  GROUP BY structure_id
),
-- Earthwork / blanketing: scope and completed km at the 100% milestone
ew AS (
  SELECT contract_id, structure, work_type,
         max(scope) AS scope_km,
         sum(COALESCE(completed_upto_last_month, 0) + COALESCE(completed_this_month, 0)) AS done_km
  FROM dbo.vw_earthwork_payments
  WHERE milestone = '100%'
  GROUP BY contract_id, structure, work_type
),
-- TDC = latest expected finish; track work scope = average activity scope
act AS (
  SELECT contract_id, structure, structure_type,
         max(expected_finish) AS tdc,
         avg(scope)           AS avg_scope
  FROM dbo.activities_view
  GROUP BY contract_id, structure, structure_type
),
-- Actual % for bridges, stations, track work = sum of actual activity shares up to today
-- (vw_work_scurve_data, category 'actual'; structure_per is a fraction of the structure)
scv AS (
  SELECT contract_id, structure_type, structure,
         LEAST(100, 100 * COALESCE(sum(structure_per) FILTER (
           WHERE lower(COALESCE(category, '')) = 'actual'
             AND CASE WHEN month::text ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}' THEN month::text::date END
                 <= current_date), 0))::numeric AS actual_pct
  FROM dbo.vw_work_scurve_data
  GROUP BY contract_id, structure_type, structure
),
-- Utilities, one row each (the view repeats rows per progress / file), chainage text '25800 - 25900'
util AS (
  SELECT DISTINCT ON (utility_shifting_id)
         utility_shifting_id AS id,
         contract_id_fk,
         impacted_contract_id_fk,
         trim(split_part(chainage, '-', 1))::numeric AS from_ch,
         trim(split_part(chainage, '-', 2))::numeric AS to_ch,
         scope::numeric     AS scope,
         completed::numeric AS completed,
         utility_type_fk    AS type,
         shifting_status_fk AS status,
         remarks
  FROM dbo.vw_utility_details
  WHERE chainage ~ '^\s*[0-9]+(\.[0-9]+){0,1}\s*-\s*[0-9]+(\.[0-9]+){0,1}\s*$'
  ORDER BY utility_shifting_id
),
-- Open issues per structure. An issue is linked to a structure through dbo.issue_structure
-- (issue_id_fk -> structure_id_fk). The view repeats an issue per file / history row, so count distinct.
iss AS (
  SELECT st.structure_id_fk AS structure_id, count(DISTINCT i.issue_id) AS n
  FROM dbo.vw_issue_details AS i
  JOIN dbo.issue_structure  AS st ON st.issue_id_fk = i.issue_id
  WHERE lower(COALESCE(i.status_fk, '')) NOT IN ('closed', 'resolved')
  GROUP BY st.structure_id_fk
),
-- Drawings (dbo.design_tracking_view, one row per drawing).
-- A drawing belongs to a structure of the same contract when its "structure" column holds the
-- structure name OR the structure id (some rows store the id, e.g. '483').
-- General = drawing_type starting with 'GAD'; everything else is Detailed.
-- Approved = overall_status 'Approved'; any other status counts as pending.
dsg AS (
  SELECT s.structure_id,
         count(*) FILTER (WHERE d.kind = 'G')                     AS g_total,
         count(*) FILTER (WHERE d.kind = 'G' AND NOT d.approved)  AS g_pending,
         count(*) FILTER (WHERE d.kind = 'D')                     AS d_total,
         count(*) FILTER (WHERE d.kind = 'D' AND NOT d.approved)  AS d_pending
  FROM (
    SELECT contract_id, structure, structure_type,
           CASE WHEN drawing_type ILIKE 'GAD%' THEN 'G' ELSE 'D' END AS kind,
           lower(btrim(COALESCE(overall_status, ''))) = 'approved'  AS approved
    FROM dbo.design_tracking_view
  ) d
  JOIN dbo.structure s ON s.contract_id_fk = d.contract_id
                      -- same structure type too: Earthwork / Blanketing / Bridge can share one name
                      AND lower(btrim(s.structure_type_fk)) = lower(btrim(d.structure_type))
                      AND (s.structure_name = d.structure OR s.structure_id::text = btrim(d.structure))
  GROUP BY s.structure_id
),
base AS (
  SELECT s.structure_id AS id,
         s.contract_id_fk AS contract_id,
         c.contract_short_name AS contract,
         c.project_id_fk AS project_id,
         s.structure_type_fk AS type,
         s.structure_name AS name,
         COALESCE(NULLIF(s.status, ''), 'Active') AS status,
         COALESCE(land.from_ch, s.from_chainage) AS from_ch,
         COALESCE(land.to_ch,   s.to_chainage)   AS to_ch,
         COALESCE(land.acquired_m, 0)::numeric   AS acquired_m,
         CASE WHEN s.structure_type_fk IN ('Earthwork', 'Blanketing', 'Track Work') THEN 'km' ELSE 'm' END AS unit,
         CASE WHEN s.structure_type_fk IN ('Earthwork', 'Blanketing', 'Track Work') THEN 1000.0 ELSE 1.0 END AS unit_div,
         ew.scope_km, ew.done_km,
         act.tdc, act.avg_scope,
         scv.actual_pct,
         COALESCE(iss.n, 0) AS issues,
         dsg.g_total, dsg.g_pending, dsg.d_total, dsg.d_pending
  FROM dbo.structure s
  LEFT JOIN dbo.contract c ON c.contract_id = s.contract_id_fk
  LEFT JOIN land ON land.structure_id = s.structure_id
  LEFT JOIN ew   ON ew.contract_id = s.contract_id_fk
                AND ew.structure   = s.structure_name
                AND ew.work_type   = s.structure_type_fk
  LEFT JOIN act  ON act.contract_id    = s.contract_id_fk
                AND act.structure      = s.structure_name
                AND act.structure_type = s.structure_type_fk
  LEFT JOIN scv  ON scv.contract_id    = s.contract_id_fk
                AND scv.structure      = s.structure_name
                AND scv.structure_type = s.structure_type_fk
  LEFT JOIN iss  ON iss.structure_id = s.structure_id
  LEFT JOIN dsg  ON dsg.structure_id = s.structure_id
  WHERE s.structure_type_fk IN ('Earthwork', 'Blanketing', 'Track Work',
                                'Major Bridge', 'Minor Bridge', 'RUB', 'ROB', 'Stations')
),
rws AS (
  SELECT b.id, b.contract_id, b.contract, b.project_id, b.type, b.name, b.status,
         b.from_ch, b.to_ch, b.unit, b.unit_div,
         CASE
           WHEN b.type IN ('Earthwork', 'Major Bridge', 'Minor Bridge', 'RUB', 'ROB', 'Stations')
             THEN round((LEAST(b.acquired_m, b.to_ch - b.from_ch) / b.unit_div)::numeric, 3)
           WHEN b.type = 'Blanketing'
             THEN (SELECT round(LEAST(sum(e.done_km), b.scope_km), 3) FROM ew e
                   WHERE e.contract_id = b.contract_id AND e.work_type = 'Earthwork'
                     AND e.structure = b.name)
           WHEN b.type = 'Track Work'
             THEN (SELECT round(LEAST(sum(e.done_km), b.avg_scope), 3) FROM ew e
                   WHERE e.contract_id = b.contract_id AND e.work_type = 'Blanketing'
                     AND e.structure = b.name)
         END AS front_available,
         CASE
           WHEN b.type IN ('Earthwork', 'Major Bridge', 'Minor Bridge', 'RUB', 'ROB', 'Stations')
             THEN round(((b.to_ch - b.from_ch) / b.unit_div)::numeric, 3)
           WHEN b.type = 'Blanketing' THEN round(b.scope_km, 3)
           WHEN b.type = 'Track Work' THEN round(b.avg_scope, 3)
         END AS front_total,
         ut.total AS utility_total,
         ut.done  AS utility_done,
         b.issues,
         b.g_total, b.g_pending, b.d_total, b.d_pending,
         CASE
           WHEN b.type IN ('Earthwork', 'Blanketing') THEN to_char(b.scope_km, 'FM999990.0') || ' km'
           WHEN b.type = 'Track Work'                 THEN to_char(b.avg_scope, 'FM999990.0') || ' km'
           ELSE '100%'
         END AS scope,
         -- Actual: earthwork / blanketing / tunnel from vw_earthwork_payments (100% milestone),
         --         everything else from vw_work_scurve_data
         CASE
           WHEN b.type IN ('Earthwork', 'Blanketing', 'Tunnel')
             THEN LEAST(100, round(100 * COALESCE(b.done_km, 0) / NULLIF(b.scope_km, 0), 1))
           ELSE round(b.actual_pct, 1)
         END AS actual,
         -- Actual in km where the work is measured in km (earthwork, blanketing, tunnel, track work)
         CASE
           WHEN b.type IN ('Earthwork', 'Blanketing', 'Tunnel') THEN round(COALESCE(b.done_km, 0)::numeric, 2)
           WHEN b.type = 'Track Work' AND b.actual_pct IS NOT NULL THEN round((b.avg_scope * b.actual_pct / 100)::numeric, 2)
         END AS actual_km,
         b.tdc
  FROM base b
  LEFT JOIN LATERAL (
    SELECT round(sum(x.ol) / b.unit_div, 3)         AS total,
           round(sum(x.ol * x.pct) / b.unit_div, 3) AS done
    FROM (
      SELECT GREATEST(0, LEAST(u.to_ch, b.to_ch) - GREATEST(u.from_ch, b.from_ch)) AS ol,
             LEAST(1, COALESCE(u.completed / NULLIF(u.scope, 0), 0))              AS pct
      FROM util u
      WHERE b.from_ch IS NOT NULL AND b.to_ch IS NOT NULL
        AND (u.contract_id_fk = b.contract_id OR u.impacted_contract_id_fk = b.contract_id)
        AND u.from_ch < b.to_ch AND u.to_ch > b.from_ch
    ) x
  ) ut ON true
),
-- Provisional exception rule: open issues, then pending drawings, otherwise on track.
final AS (
  SELECT r.*,
         CASE
           WHEN r.issues > 0 THEN 'Open Issues'
           WHEN COALESCE(r.g_pending, 0) + COALESCE(r.d_pending, 0) > 0 THEN 'Drawing Pending'
           ELSE 'On Track'
         END AS exception
  FROM rws r
)