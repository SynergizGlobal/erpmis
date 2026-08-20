package com.swr.swrbackend.DTO;

/**
 * One row of the p02.earthwork array - a single (kind, from_chainage,
 * to_chainage) group straight off dbo.vw_execution_stripchart_overview.
 * Kept the class name EarthworkStretch for continuity with the controller/
 * older callers, but the shape is now FLAT (matches Python's
 * _earthwork_from_view(), the sole earthwork source build_p02() calls):
 *   kind   - "cut" | "fill" | "blanket"
 *   layers - COUNT(DISTINCT activity_name) for this chainage/kind group
 *   qty    - SUM(scope)
 *   pct    - scope-weighted progress 0..1 (0 until the view has a progress column)
 * formationRender.js's earthworkStrip() reads these fields directly.
 */
public class EarthworkStretch {
    public String kind;
    public double fromM;
    public double toM;
    public int layers;
    public double qty;
    public double pct;

    public EarthworkStretch() {}

    public EarthworkStretch(String kind, double fromM, double toM, int layers, double qty, double pct) {
        this.kind = kind;
        this.fromM = fromM;
        this.toM = toM;
        this.layers = layers;
        this.qty = qty;
        this.pct = pct;
    }
}
