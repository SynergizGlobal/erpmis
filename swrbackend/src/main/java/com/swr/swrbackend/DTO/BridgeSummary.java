package com.swr.swrbackend.DTO;

import java.util.ArrayList;
import java.util.List;

/**
 * One row of the /api/bridges list. BridgeList.jsx reads b.name/b.type/b.cls
 * directly, and filters/searches on those - keep the field names as-is.
 */
public class BridgeSummary {
    public int id;
    public String s;      // raw structure name (kept for parity with the Python payload)
    public String name;
    public String type;
    public String cls;
    public Object proj;
    public int ncomp;
    public double pct;

    /** /api/bridge?s=<name> response shape. */
    public static class Detail {
        public String structure;
        public String type;
        public String cls;
        public Object project;
        public String contract = "";
        public String minDate = "current";
        public String maxDate = "current";
        public List<ComponentSeries> components = new ArrayList<>();
    }

    public static class ComponentSeries {
        public String component;
        public List<SeriesPoint> series = new ArrayList<>();
    }

    public static class SeriesPoint {
        public String date;
        public Double pct;
        public String cat = ""; // SWR has no Planned/Actual split - always empty, kept for shape parity with WCR

        public SeriesPoint() {}

        public SeriesPoint(String date, Double pct) {
            this.date = date;
            this.pct = pct;
        }
    }
}
