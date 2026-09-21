package com.swr.swrbackend.DTO;

/**
 * One detail row for the earthwork strip's right-click INSPECT popup - a single
 * activity/layer at a chainage segment, read straight from
 * dbo.vw_execution_stripchart_overview (no extra tables):
 *   layer      - activity_name (each activity = a layer)
 *   component  - component (context)
 *   unit       - unit column (e.g. Cum)
 *   qty        - scope
 *   pct        - completed, normalised to 0..1
 *   rfi        - rfi_id (Request For Inspection id, per chainage/activity)
 *   inspected  - inspection_date (yyyy-mm-dd) or ""
 * Returned by GET /api/segment?from=&to=&kind=  (FormationService.segmentDetail).
 */
public class SegmentRow {
    public String layer;
    public String component;
    public String unit;
    public Double qty;
    public double pct;
    public String rfi;
    public String inspected;

    public SegmentRow() {}

    public SegmentRow(String layer, String component, String unit, Double qty, double pct, String rfi, String inspected) {
        this.layer = layer;
        this.component = component;
        this.unit = unit;
        this.qty = qty;
        this.pct = pct;
        this.rfi = rfi;
        this.inspected = inspected;
    }
}
