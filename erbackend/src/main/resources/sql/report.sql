-- Appended to common.sql (which ends with the CTE "final"). Returns one JSON document for ONE project:
-- summary cards and one row per structure. The project id (for example P01) is bound as the only parameter.
, fp AS (
  SELECT * FROM final WHERE project_id = ?
)
SELECT jsonb_build_object(
  'summary',
    (SELECT jsonb_build_object(
        'structuresMonitored',     count(*),
        'criticalExceptions',      count(*) FILTER (WHERE exception IN ('Drawing Pending', 'Open Issues')),
        'generalDrawingsPending',  COALESCE(sum(g_pending), 0),
        'detailedDrawingsPending', COALESCE(sum(d_pending), 0),
        'utilityShiftingImpacted', count(*) FILTER (WHERE utility_total > 0 AND utility_done < utility_total))
     FROM fp),
  'structures',
    COALESCE(
      (SELECT jsonb_agg(jsonb_build_object(
          'id',              f.id,
          'contractId',      f.contract_id,
          'contract',        f.contract,
          'type',            f.type,
          'name',            f.name,
          'unit',            f.unit,
          'frontAvailable',  f.front_available,
          'frontTotal',      f.front_total,
          'utilityDone',     f.utility_done,
          'utilityTotal',    f.utility_total,
          'generalDrawing',  CASE WHEN COALESCE(f.g_total, 0) = 0 THEN NULL
                              WHEN f.g_pending = 0 THEN 'Approved' ELSE 'Under Review' END,
          'detailedDrawing', CASE WHEN COALESCE(f.d_total, 0) = 0 THEN NULL
                              WHEN f.d_pending = 0 THEN 'Approved' ELSE 'Under Review' END,
          'issues',          f.issues,
          'scope',           f.scope,
          'actual',          f.actual,
          'actualKm',        f.actual_km,
          'tdc',             to_char(f.tdc, 'YYYY-MM-DD'),
          'exception',       f.exception)
                ORDER BY f.contract_id,
                 CASE f.type
                   WHEN 'Earthwork'    THEN 1
                   WHEN 'Blanketing'   THEN 2
                   WHEN 'Major Bridge' THEN 3
                   WHEN 'Minor Bridge' THEN 4
                   WHEN 'RUB'          THEN 5
                   WHEN 'ROB'          THEN 6
                   WHEN 'Track Work'   THEN 7
                   WHEN 'Stations'     THEN 8
                   ELSE 9
                 END,
                 f.from_ch NULLS LAST, f.name)
       FROM fp f),
      '[]'::jsonb)
)::text AS json
