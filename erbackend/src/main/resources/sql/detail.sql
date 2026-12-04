-- Appended to common.sql (which ends with the CTE "final"). Returns the popup JSON per structure
-- (id in column sid). Every source view is read once and grouped, not once per structure.
-- The repository removes the last WHERE line to load every structure at once.
, fp AS (
  SELECT r.id AS sid, r.unit_div, r.from_ch AS rf, r.to_ch AS rt,
         COALESCE(m.overlap_from_ch, r.from_ch) AS f,
         COALESCE(m.overlap_to_ch,   r.to_ch)   AS t,
         COALESCE(m.overlap_length,  r.to_ch - r.from_ch) AS len,
         CASE WHEN m.land_status = 'Acquired' THEN 'Available' ELSE 'Not Available' END AS st,
         CASE WHEN m.mapping_status = 'Unmapped' THEN 'Land not mapped' END AS rm
  FROM dbo.vw_structure_la_chainage_mapping m
  JOIN final r ON r.id = m.structure_id
),
fpg AS (
  SELECT fp.*,
         max(t) OVER (PARTITION BY sid ORDER BY f, t
                      ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING) AS pt
  FROM fp
  WHERE f IS NOT NULL
),
fall AS (
  SELECT sid, unit_div, f, t, len, st, rm FROM fp
  UNION ALL
  SELECT sid, unit_div, COALESCE(pt, rf), f, f - COALESCE(pt, rf), 'Not Available', 'No land record'
  FROM fpg
  WHERE rf IS NOT NULL AND COALESCE(pt, rf) < f
  UNION ALL
  SELECT sid, unit_div, mt, rt, rt - mt, 'Not Available', 'No land record'
  FROM (SELECT sid, unit_div, rt, max(t) AS mt FROM fp WHERE f IS NOT NULL GROUP BY sid, unit_div, rt) z
  WHERE rt IS NOT NULL AND rt > mt
),
fq AS (
  SELECT fall.*,
         row_number() OVER (PARTITION BY sid ORDER BY f NULLS LAST, t)
       - row_number() OVER (PARTITION BY sid, st ORDER BY f NULLS LAST, t) AS grp
  FROM fall
),
fr AS (
  SELECT sid, st, grp, min(f) AS f, max(t) AS t,
         sum(len) / max(unit_div) AS len,
         COALESCE(string_agg(DISTINCT rm, '; '), '–') AS rm
  FROM fq
  GROUP BY sid, st, grp
),
fsg AS (
  SELECT sid,
         jsonb_agg(jsonb_build_object(
           'from', f, 'to', t,
           'length', round(len::numeric, 3),
           'status', st, 'remarks', rm) ORDER BY f NULLS LAST) AS segs,
         count(*) FILTER (WHERE st = 'Not Available') AS bad
  FROM fr
  GROUP BY sid
),
usg AS (     -- utilities overlapping each structure (same contract)
  SELECT r.id AS sid,
         jsonb_agg(jsonb_build_object(
           'from', u.from_ch, 'to', u.to_ch,
           'length', round(GREATEST(0, LEAST(u.to_ch, r.to_ch) - GREATEST(u.from_ch, r.from_ch)) / r.unit_div, 3),
           'status', CASE WHEN u.scope > 0 AND u.completed >= u.scope THEN 'Completed'
                          ELSE COALESCE(NULLIF(u.status, ''), 'Pending') END,
           'type',    COALESCE(NULLIF(u.type, ''), '–'),
           'remarks', COALESCE(NULLIF(u.remarks, ''), '–'))
           ORDER BY u.from_ch) AS segs,
         count(*) FILTER (WHERE NOT (u.scope > 0 AND u.completed >= u.scope)
                            AND COALESCE(NULLIF(u.status, ''), 'Pending') <> 'Completed') AS bad
  FROM final r
  JOIN util u ON (u.contract_id_fk = r.contract_id OR u.impacted_contract_id_fk = r.contract_id)
             AND u.from_ch < r.to_ch AND u.to_ch > r.from_ch
  WHERE r.from_ch IS NOT NULL AND r.to_ch IS NOT NULL
  GROUP BY r.id
),
drw AS (     -- drawings per structure id (matched by structure name or structure id), kind (G = GAD, D = other) and drawing type
  SELECT s.structure_id AS sid,
         CASE WHEN v.drawing_type ILIKE 'GAD%' THEN 'G' ELSE 'D' END AS kind,
         COALESCE(NULLIF(v.drawing_type, ''), 'Other') AS cat,
         min(s.structure_name) AS strc,   -- structure name (a drawing that stores the structure id is shown by name)
         count(*) AS total,
         count(*) FILTER (WHERE lower(btrim(COALESCE(v.overall_status, ''))) = 'approved') AS appr,
--         COALESCE(string_agg(DISTINCT COALESCE(NULLIF(v.current_status, ''), NULLIF(v.overall_status, ''), 'Not started'), '; ')
--                  FILTER (WHERE lower(btrim(COALESCE(v.overall_status, ''))) <> 'approved'), '–') AS rm

         -- Remarks: overall status first, then the stage reached, e.g. "Under Review (Approved - Proof Consultant)"
COALESCE(string_agg(DISTINCT COALESCE(NULLIF(v.overall_status, ''), 'Not started')
                             || COALESCE(' (' || NULLIF(v.current_status, '') || ')', ''), '; ')
         FILTER (WHERE lower(btrim(COALESCE(v.overall_status, ''))) <> 'approved'), '–') AS rm
  FROM dbo.design_tracking_view v
  JOIN dbo.structure s ON s.contract_id_fk = v.contract_id
                      -- same structure type too: Earthwork / Blanketing / Bridge can share one name
                      AND lower(btrim(s.structure_type_fk)) = lower(btrim(v.structure_type))
                      AND (s.structure_name = v.structure OR s.structure_id::text = btrim(v.structure))
  GROUP BY 1, 2, 3
),
dg AS (
  SELECT sid, kind,
         jsonb_agg(jsonb_build_object('structure', strc, 'category', cat, 'total', total, 'approved', appr,
                                      'pending', total - appr, 'remarks', rm) ORDER BY cat) AS rows
  FROM drw
  GROUP BY sid, kind
),
isg AS (     -- issues per structure id, linked through dbo.issue_structure (open and closed)
  SELECT x.structure_id,
         jsonb_agg(jsonb_build_object(
           'id',          'ISS-' || lpad(x.issue_id::text, 3, '0'),
           'category',    x.category_fk,
           'description', COALESCE(NULLIF(x.title, ''), x.description),
           'status',      x.status_fk,
           'raisedOn',    to_char(x.raised, 'YYYY-MM-DD'),
           'targetDate',  NULL::text) ORDER BY x.raised, x.issue_id) AS items
  FROM (
    SELECT DISTINCT ON (st.structure_id_fk, v.issue_id)
           st.structure_id_fk AS structure_id, v.issue_id, v.category_fk, v.title, v.description, v.status_fk,
           COALESCE(v.date, v.created_date) AS raised
    FROM dbo.vw_issue_details v
    JOIN dbo.issue_structure st ON st.issue_id_fk = v.issue_id
    ORDER BY st.structure_id_fk, v.issue_id
  ) x
  GROUP BY x.structure_id
)
SELECT r.id AS sid, jsonb_build_object(
  'id',       r.id,
  'contract', r.contract,
  'type',     r.type,
  'name',     r.name,
  'status',   r.status,
  'tabCounts', jsonb_build_object(
      'front', COALESCE(
                 CASE WHEN r.type IN ('Earthwork', 'Major Bridge', 'Minor Bridge', 'RUB', 'ROB', 'Stations')
                        THEN fsg.bad
                      ELSE (r.front_total > COALESCE(r.front_available, 0))::int
                 END, 0),
      'utility',  COALESCE(usg.bad, 0),
      'general',  COALESCE(r.g_pending, 0),
      'detailed', COALESCE(r.d_pending, 0),
      'issues',   r.issues),
    'front', jsonb_build_object(
      'available', r.front_available,
      'total',     r.front_total,
      'unit',      r.unit,
      'segments',  CASE WHEN r.type IN ('Blanketing', 'Track Work')
                         AND r.front_total IS NOT NULL AND r.from_ch IS NOT NULL
                        THEN (SELECT COALESCE(jsonb_agg(q.x ORDER BY (q.x->>'from')::numeric), '[]'::jsonb)
                              FROM (
                                SELECT jsonb_build_object('from', r.from_ch, 'to', r.from_ch + a.v * 1000,
                                         'length', a.v, 'status', 'Available',
         'remarks', CASE WHEN r.type = 'Blanketing' THEN 'Earthwork completed' ELSE 'Blanketing completed' END) AS x
                                FROM (SELECT LEAST(COALESCE(r.front_available, 0), r.front_total) AS v) a
                                WHERE a.v > 0
                                UNION ALL
                                SELECT jsonb_build_object('from', r.from_ch + a.v * 1000, 'to', r.from_ch + r.front_total * 1000,
                                         'length', r.front_total - a.v, 'status', 'Not Available',
           'remarks', CASE WHEN r.type = 'Blanketing' THEN 'Earthwork pending' ELSE 'Blanketing pending' END)
                                FROM (SELECT LEAST(COALESCE(r.front_available, 0), r.front_total) AS v) a
                                WHERE r.front_total > a.v
                              ) q)
                        ELSE COALESCE(fsg.segs, '[]'::jsonb) END),
  'utility', jsonb_build_object(
      'done',     r.utility_done,
      'total',    r.utility_total,
      'unit',     r.unit,
      'segments', COALESCE(usg.segs, '[]'::jsonb)),
  'generalDrawings',  jsonb_build_object(
      'status', CASE WHEN COALESCE(r.g_total, 0) = 0 THEN NULL
                     WHEN r.g_pending = 0 THEN 'Approved' ELSE 'Under Review' END,
      'rows',   COALESCE(gd.rows, '[]'::jsonb)),
  'detailedDrawings', jsonb_build_object(
      'status', CASE WHEN COALESCE(r.d_total, 0) = 0 THEN NULL
                     WHEN r.d_pending = 0 THEN 'Approved' ELSE 'Under Review' END,
      'rows',   COALESCE(dd.rows, '[]'::jsonb)),
  'issues', COALESCE(isg.items, '[]'::jsonb)
)::text AS json
FROM final r
LEFT JOIN fsg ON fsg.sid = r.id
LEFT JOIN usg ON usg.sid = r.id
LEFT JOIN dg gd ON gd.sid = r.id AND gd.kind = 'G'
LEFT JOIN dg dd ON dd.sid = r.id AND dd.kind = 'D'
LEFT JOIN isg ON isg.structure_id = r.id
WHERE r.id = ?