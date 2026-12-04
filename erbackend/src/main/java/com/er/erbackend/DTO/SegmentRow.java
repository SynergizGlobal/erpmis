package com.er.erbackend.DTO;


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
