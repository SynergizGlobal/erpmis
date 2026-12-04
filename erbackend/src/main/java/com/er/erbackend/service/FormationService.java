package com.er.erbackend.service;

import com.er.erbackend.DTO.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Java port of the updated run/serve_er.py. VIEW-ONLY: everything (bridges,
 * geometry, parts list, chainage, earthwork, sections) comes from
 * dbo.vw_execution_stripchart_overview - dbo.structure / dbo.progress are no
 * longer consulted for the main payload. A structure is only returned if the
 * view carries enough detail to build it; otherwise it's reported in
 * `incomplete` and hidden, exactly like Python's build_p02().
 */
@Service
public class FormationService {

    private static final String VIEW = "dbo.vw_execution_stripchart_overview";

    private final JdbcTemplate jdbc;
    // The civil strip chart reads a ONCE-A-DAY snapshot of the heavy view directly (fast), with an
    // automatic fallback to the live view. The backend creates + refreshes that snapshot daily
    // (see StripchartExtractJob). Drill-down/detail queries stay on the live VIEW so a clicked
    // bridge/segment is always current.
    private final StripchartExtractJob extract;

    // simple one-shot caches, same as Python's module-level globals
    private volatile Object cachedTableProject; // dbo.structure-based pick, used only as the earthwork fallback (mirrors pick_project())
    private volatile String cachedProgCol = "__unset__"; // "__unset__" = not probed yet, null = probed and none found


    @Autowired
    public FormationService(JdbcTemplate jdbc, StripchartExtractJob extract) {
        this.jdbc = jdbc;
        this.extract = extract;
    }

    // ── dbo.structure-based project pick (kept ONLY because the Python
    //    earthwork-from-view function still falls back to it) ────────────
    private Object pickProjectFromStructureTable() {
        if (cachedTableProject != null) return cachedTableProject;
        List<Map<String, Object>> rows = jdbc.queryForList(
                "SELECT project_id_fk, COUNT(*) n FROM dbo.structure " +
                "WHERE from_chainage IS NOT NULL " +
                "GROUP BY project_id_fk ORDER BY n DESC");
        if (rows.isEmpty()) return null;
        cachedTableProject = rows.get(0).get("project_id_fk");
        return cachedTableProject;
    }

    // ── which project, picked from the VIEW itself ──────────────────────
    private Object pickProjectFromView() {
        try {
            List<Map<String, Object>> rows = jdbc.queryForList(
                    "SELECT project_id, COUNT(*) c FROM " + VIEW + " GROUP BY project_id ORDER BY c DESC LIMIT 1");
            return rows.isEmpty() ? null : rows.get(0).get("project_id");
        } catch (Exception e) {
            return null;
        }
    }

    // ── geometry from the view's component rows ONLY (no dbo.structure) ─
    static class Geometry {
        int spans = 1, piers = 0, supports = 2, cells = 1;
        Double spanLen, cellW, cellH;
    }

    /** Returns null when the view lacks the component detail needed to build the structure ("data incomplete"). */
    Geometry geomFromView(String ptype, List<String[]> componentRows, Double length) {
        if (componentRows == null || componentRows.isEmpty()) return null; // only a summary row -> can't build it
        Map<String, Set<String>> byComp = new LinkedHashMap<>();
        for (String[] row : componentRows) {
            String cn = row[0] == null ? "" : row[0];
            String cid = row[1] == null ? "" : row[1].trim().toUpperCase();
            byComp.computeIfAbsent(cn, k -> new LinkedHashSet<>()).add(cid);
        }
        String u = ptype == null ? "" : ptype.toUpperCase();
        boolean isBox = u.contains("BOX") && !u.contains("PSC");
        Geometry g = new Geometry();
        if (isBox) {
            Set<String> need = new LinkedHashSet<>(Arrays.asList("Foundation", "Bottom Slab", "Haunch & Side Walls", "Top Slab"));
            if (!byComp.keySet().containsAll(need)) return null; // missing an essential box component -> incomplete
            Set<String> haunchWalls = byComp.getOrDefault("Haunch & Side Walls", Collections.emptySet());
            List<String> walls = new ArrayList<>();
            for (String id : haunchWalls) if (id.contains("SIDE WALL")) walls.add(id);
            g.cells = walls.size() >= 2 ? Math.max(1, walls.size() - 1) : 1;
            g.spans = 1; g.piers = 0; g.supports = 2; g.spanLen = null; g.cellW = null; g.cellH = null;
            return g;
        }
        Set<String> sup = byComp.get("Abutment/Pier");
        if (sup == null || sup.isEmpty()) return null; // no support layout in the view -> incomplete
        int nSup = sup.size();
        int nPier = 0;
        for (String id : sup) if (id.startsWith("P")) nPier++;
        int spans = Math.max(1, nSup - 1);
        g.spans = spans; g.piers = nPier; g.supports = nSup; g.cells = 1;
        g.spanLen = length != null ? length / spans : null;
        g.cellW = null; g.cellH = null;
        return g;
    }

    // ── progress column auto-detect on the view (cached; may not exist yet) ─
    private String viewProgCol() {
        if (!"__unset__".equals(cachedProgCol)) return cachedProgCol;
        try {
            List<Map<String, Object>> rows = jdbc.queryForList(
                    "SELECT column_name FROM information_schema.columns " +
                    "WHERE table_name = 'vw_execution_stripchart_overview' " +
                    "  AND (column_name ILIKE '%prog%' OR column_name ILIKE '%complete%' " +
                    "       OR column_name ILIKE '%pct%' OR column_name ILIKE '%percent%') " +
                    "  AND column_name NOT ILIKE '%project%' " +
                    "ORDER BY column_name LIMIT 1");
            cachedProgCol = rows.isEmpty() ? null : (String) rows.get(0).get("column_name");
        } catch (Exception e) {
            cachedProgCol = null;
        }
        return cachedProgCol;
    }

    /** Normalise a progress value to 0..1 (handles either a 0..1 or 0..100 scale). */
    private static double normPct(Object v) {
        if (v == null) return 0.0;
        double f;
        try { f = Double.parseDouble(String.valueOf(v)); } catch (Exception e) { return 0.0; }
        if (f > 1.5) f /= 100.0; // looks like a 0..100 percentage
        return Math.max(0.0, Math.min(1.0, f));
    }

    /**
     * Earthwork from the view, RECONCILED into one clean per-cell profile.
     * The view mixes TWO sets of rows for the SAME fill: EXECUTED lifts (have an rfi_id - the layers actually
     * built, e.g. 1..16) and PLANNED layers (no rfi_id - the rest of the design depth, e.g. 17..39).
     * `completed` can't be trusted on the planned rows (broken constant there), so DONE = has an rfi_id. Per cell:
     *   depth = COUNT(distinct layer numbers, planned union executed); done = distinct EXECUTED layer numbers;
     *   pct = done / depth   (e.g. 16 of 39 = 41%). Java port of serve_er._earthwork_from_view().
     */
    List<EarthworkStretch> earthworkFromView(Object project) {
        Object proj = project != null ? project : pickProjectFromStructureTable();
        String sql = "SELECT CASE WHEN structure_type='Blanketing' THEN 'blanket' " +
                "            WHEN component ILIKE '%cut%' THEN 'cut' ELSE 'fill' END AS kind, " +
                "       from_chainage AS a, to_chainage AS b, activity_name AS act, " +
                "       COALESCE(scope,0) AS scope, rfi_id AS rfi " +
                "FROM " + extract.activeView() + " " +
                "WHERE structure_type IN ('Earthwork','Blanketing') " +
                "  AND from_chainage IS NOT NULL AND to_chainage IS NOT NULL " +
                "  AND (to_chainage - from_chainage) < 2000 " +               // drop whole-line data anomalies
                "  AND project_id = ?";
        List<Map<String, Object>> rows;
        try { rows = jdbc.queryForList(sql, proj); } catch (Exception e) { return new ArrayList<>(); }

        Map<String, Map<String, PlannedCell>> planned = new HashMap<>();   // kind -> "a|b" -> cell (no rfi_id)
        Map<String, List<Object[]>> execLifts = new HashMap<>();           // kind -> [a,b,layerNo]  (has rfi_id)
        for (Map<String, Object> r : rows) {
            String kind = (String) r.get("kind");
            Double a = toDouble(r.get("a")), b = toDouble(r.get("b"));
            if (kind == null || a == null || b == null) continue;
            double aa = a, bb = (b <= a ? a + 0.001 : b);
            double scope = toDoubleOr0(r.get("scope"));
            Object ln = ewLayerNo(r.get("act") == null ? "" : String.valueOf(r.get("act")));
            boolean done = r.get("rfi") != null && !String.valueOf(r.get("rfi")).isEmpty();
            if (done) {
                execLifts.computeIfAbsent(kind, k -> new ArrayList<>()).add(new Object[]{aa, bb, ln});
            } else {
                PlannedCell c = planned.computeIfAbsent(kind, k -> new HashMap<>())
                        .computeIfAbsent(aa + "|" + bb, k -> new PlannedCell(aa, bb));
                c.nums.add(ln); c.qty += scope;
            }
        }
        List<EarthworkStretch> out = new ArrayList<>();
        Set<String> kinds = new HashSet<>(); kinds.addAll(planned.keySet()); kinds.addAll(execLifts.keySet());
        for (String kind : kinds) {
            List<PlannedCell> pcells = new ArrayList<>(planned.getOrDefault(kind, new HashMap<>()).values());
            pcells.sort(Comparator.comparingDouble(c -> c.a));
            List<Object[]> exs = execLifts.getOrDefault(kind, new ArrayList<>());
            TreeSet<Double> bset = new TreeSet<>();
            for (PlannedCell c : pcells) { bset.add(c.a); bset.add(c.b); }
            for (Object[] e : exs) { bset.add((Double) e[0]); bset.add((Double) e[1]); }
            if (bset.size() < 2) continue;
            Double[] bs = bset.toArray(new Double[0]);
            List<Object[]> ev = new ArrayList<>();                          // executed sweep events {pos, type(+1/-1), layerNo}
            for (Object[] e : exs) {
                ev.add(new Object[]{(Double) e[0], 1, e[2]});
                ev.add(new Object[]{(Double) e[1], -1, e[2]});
            }
            ev.sort((x, y) -> {
                int c = Double.compare((Double) x[0], (Double) y[0]);
                return c != 0 ? c : Integer.compare((Integer) x[1], (Integer) y[1]);
            });
            int ei = 0, pi = 0;
            Map<Object, Integer> active = new HashMap<>();
            for (int i = 0; i < bs.length - 1; i++) {
                double x0 = bs[i], x1 = bs[i + 1];
                if (x1 - x0 < 1e-6) continue;
                while (ei < ev.size() && (Double) ev.get(ei)[0] <= x0 + 1e-9) {
                    Object[] e = ev.get(ei); Object ln = e[2]; int typ = (Integer) e[1];
                    if (typ == 1) active.merge(ln, 1, Integer::sum);
                    else { Integer v = active.get(ln); if (v != null) { if (v <= 1) active.remove(ln); else active.put(ln, v - 1); } }
                    ei++;
                }
                double mid = (x0 + x1) / 2.0;
                while (pi < pcells.size() && pcells.get(pi).b <= mid) pi++;
                double pq = 0; Set<Object> plannedNums = new HashSet<>();
                if (pi < pcells.size()) {
                    PlannedCell c = pcells.get(pi);
                    if (c.a <= mid && mid < c.b) { plannedNums = c.nums; pq = c.qty * ((x1 - x0) / (c.b - c.a)); }
                }
                Set<Object> all = new HashSet<>(active.keySet()); all.addAll(plannedNums);   // total layers built ∪ planned
                int depth = all.size();
                if (depth <= 0) continue;
                double pct = Math.min(1.0, (double) active.size() / depth);
                double qty = Math.round(pq * 10) / 10.0;
                out.add(new EarthworkStretch(kind, x0, x1, depth, qty, pct));
            }
        }
        out.sort(Comparator.comparingDouble((EarthworkStretch s) -> s.fromM).thenComparing(s -> s.kind));
        return out;
    }

    /** Layer NUMBER from an activity name ("layer 8"/"Layer 17" -> 8/17); falls back to the raw name. */
    private static Object ewLayerNo(String act) {
        if (act != null) {
            Matcher m = Pattern.compile("(\\d+)").matcher(act);
            if (m.find()) return Integer.parseInt(m.group(1));
        }
        return "~" + (act == null ? "" : act);
    }

    /** One planned (no rfi_id) terrain cell: its layer-number set and quantity, keyed by exact (a,b). */
    private static final class PlannedCell {
        final double a, b; double qty = 0; final Set<Object> nums = new HashSet<>();
        PlannedCell(double a, double b) { this.a = a; this.b = b; }
    }

    /**
     * Per-activity (layer) detail for ONE earthwork segment + kind - drives the strip's right-click INSPECT popup.
     * Straight from the view: activity/layer, unit, quantity (scope), % (completed), RFI id, inspection date.
     */
    public List<SegmentRow> segmentDetail(double from, double to, String kind, Object projectArg) {
        Object proj = projectArg != null ? projectArg : pickProjectFromStructureTable();
        String kfilter;
        if ("blanket".equals(kind))  kfilter = "structure_type = 'Blanketing'";
        else if ("cut".equals(kind)) kfilter = "structure_type = 'Earthwork' AND component ILIKE '%cut%'";
        else                         kfilter = "structure_type = 'Earthwork' AND (component IS NULL OR component NOT ILIKE '%cut%')";
        // range OVERLAP (strip cells are rasterised); drop whole-line anomalies. DONE = has an rfi_id (completed is
        // a broken constant on planned rows). One row per LAYER NUMBER, ordered 1,2,3…, preferring the built copy.
        String sql = "SELECT activity_name, component, unit, scope, completed, rfi_id, inspection_date " +
                     "FROM " + VIEW + " " +
                     "WHERE project_id = ? AND from_chainage < ? AND to_chainage > ? " +
                     "  AND (to_chainage - from_chainage) < 2000 " +
                     "  AND " + kfilter;
        try {
            List<Map<String, Object>> rows = jdbc.queryForList(sql, proj, to, from);
            Map<Object, SegmentRow> byLayer = new HashMap<>();
            Map<Object, Boolean> layerDone = new HashMap<>();
            for (Map<String, Object> r : rows) {
                Object ln = ewLayerNo(str(r.get("activity_name")));
                boolean done = r.get("rfi_id") != null && !String.valueOf(r.get("rfi_id")).isEmpty();
                Double qty = r.get("scope") == null ? null : ((Number) r.get("scope")).doubleValue();
                double sc = r.get("scope") == null ? 0 : ((Number) r.get("scope")).doubleValue();
                double cp = r.get("completed") == null ? 0 : ((Number) r.get("completed")).doubleValue();
                double pct = done ? (sc > 0 ? Math.max(0, Math.min(1, cp / sc)) : 1.0) : 0.0;   // built → its %, planned → 0
                String insp = r.get("inspection_date") == null ? "" : String.valueOf(r.get("inspection_date"));
                SegmentRow row = new SegmentRow(str(r.get("activity_name")), str(r.get("component")), str(r.get("unit")),
                        qty, pct, str(r.get("rfi_id")), insp);
                if (!byLayer.containsKey(ln) || (done && !layerDone.getOrDefault(ln, false))) {
                    byLayer.put(ln, row); layerDone.put(ln, done);
                }
            }
            List<Object> keys = new ArrayList<>(byLayer.keySet());
            keys.sort((x, y) -> {
                boolean xi = x instanceof Integer, yi = y instanceof Integer;
                if (xi && yi) return Integer.compare((Integer) x, (Integer) y);
                if (xi != yi) return xi ? -1 : 1;
                return String.valueOf(x).compareTo(String.valueOf(y));
            });
            List<SegmentRow> out = new ArrayList<>();
            for (Object k : keys) out.add(byLayer.get(k));
            return out;
        } catch (Exception e) {
            return new ArrayList<>();
        }
    }

    // ══════════════════════════════════════════════════════════════════
    //  TRACK WORK  — same view, structure_type='Track Work'; works like
    //  earthwork (DONE = has an rfi_id). 12 component-level activities per
    //  chainage; chainages come straight from the view, so they auto-adjust
    //  as RFIs are raised.
    // ══════════════════════════════════════════════════════════════════
    private static final String[] TRACK_ACTS = {
        "Destressing", "Final Ballast Laying", "Machine Packing 3rd Round", "Machine Packing 2nd Round",
        "Machine Packing 1st Round", "Flash Butt Welding", "Painting", "Rail Rack Unloading", "Manual Packing",
        "Temporary Linking", "Sleeper Laying", "Ballast Spreading" };

    private static String trackAct(String name) {
        String n = name == null ? "" : name.toLowerCase();
        for (String a : TRACK_ACTS) {
            String al = a.toLowerCase();
            if (n.contains(al) || (n.length() > 3 && al.contains(n))) return a;
        }
        if (n.contains("destress")) return "Destressing";
        if (n.contains("final") && n.contains("ballast")) return "Final Ballast Laying";
        if (n.contains("ballast")) return "Ballast Spreading";
        if (n.contains("sleeper")) return "Sleeper Laying";
        if (n.contains("link")) return "Temporary Linking";
        if (n.contains("manual")) return "Manual Packing";
        if (n.contains("unload") || n.contains("rack")) return "Rail Rack Unloading";
        if (n.contains("paint")) return "Painting";
        if (n.contains("weld") || n.contains("fbw")) return "Flash Butt Welding";
        if (n.contains("pack")) {
            if (n.contains("3") || n.contains("third")) return "Machine Packing 3rd Round";
            if (n.contains("2") || n.contains("second")) return "Machine Packing 2nd Round";
            return "Machine Packing 1st Round";
        }
        return name == null ? "Track Work" : name;
    }

    /** Per-activity, per-chainage track-work segments. DONE = has an rfi_id. */
    public Map<String, Object> trackworkFromView(Object projectArg) {
        Object proj = projectArg != null ? projectArg : pickProjectFromView();
        String sql = "SELECT activity_name, component, from_chainage, to_chainage, " +
                     "COALESCE(scope,0) AS scope, rfi_id, inspection_date, unit " +
                     "FROM " + VIEW + " " +
                     "WHERE structure_type = 'Track Work' " +
                     "  AND from_chainage IS NOT NULL AND to_chainage IS NOT NULL " +
                     "  AND project_id = ? ORDER BY from_chainage";
        Map<String, List<Map<String, Object>>> segs = new LinkedHashMap<>();
        Double mnA = null, mxB = null;
        try {
            List<Map<String, Object>> rows = jdbc.queryForList(sql, proj);
            for (Map<String, Object> r : rows) {
                Double a = toDouble(r.get("from_chainage"));
                Double b = toDouble(r.get("to_chainage"));
                if (a == null || b == null) continue;
                if (b <= a) b = a + 0.001;
                String an = str(r.get("activity_name"));
                String name = trackAct(an.isEmpty() ? str(r.get("component")) : an);
                boolean hasRfi = r.get("rfi_id") != null && !String.valueOf(r.get("rfi_id")).isEmpty();
                boolean inspected = r.get("inspection_date") != null && !String.valueOf(r.get("inspection_date")).isEmpty();
                // No RFI = PLANNED only (the view holds planned scope) => Not Started (grey).
                // RFI raised, not yet inspected => In Progress (amber). RFI + inspected => Completed (green).
                String status = !hasRfi ? "not_started" : (inspected ? "completed" : "in_progress");
                Map<String, Object> seg = new HashMap<>();
                seg.put("fromM", a);
                seg.put("toM", b);
                seg.put("status", status);
                seg.put("rfi", str(r.get("rfi_id")));
                seg.put("inspDate", r.get("inspection_date") == null ? "" : String.valueOf(r.get("inspection_date")));
                seg.put("unit", str(r.get("unit")));
                seg.put("qty", toDouble(r.get("scope")));
                segs.computeIfAbsent(name, k -> new ArrayList<>()).add(seg);
                if (mnA == null || a < mnA) mnA = a;
                if (mxB == null || b > mxB) mxB = b;
            }
        } catch (Exception ignore) { }
        List<String> acts = new ArrayList<>();
        for (String a : TRACK_ACTS) if (segs.containsKey(a)) acts.add(a);
        if (acts.isEmpty()) acts = new ArrayList<>(Arrays.asList(TRACK_ACTS));
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("project", proj);
        out.put("activities", acts);
        out.put("fromM", mnA);
        out.put("toM", mxB);
        out.put("segments", segs);
        return out;
    }

    /** Resolve an RFI's signed-PDF file name from rfi_data (view rfi_id == rfi_data.rfi_id).
     *  Prefers the engineer-signed file path; falls back to signed_<txn>.pdf. Null if no signed PDF. */
    public String rfiPdfFilename(String rfiId) {
        if (rfiId == null || rfiId.isBlank()) return null;
        try {
            List<Map<String, Object>> rows = jdbc.queryForList(
                "SELECT txn_id, e_signed_file_path FROM rfi_data " +
                "WHERE rfi_id = ? AND txn_id IS NOT NULL " +
                "ORDER BY (e_sign_status = 'ENGG_SUCCESS') DESC, id DESC LIMIT 1", rfiId);
            if (rows.isEmpty()) return null;
            String path = str(rows.get(0).get("e_signed_file_path"));
            if (path != null && !path.isBlank()) return path;   // e.g. signed_engineer_<txn>.pdf
            String txn = str(rows.get(0).get("txn_id"));
            return (txn == null || txn.isBlank()) ? null : "signed_" + txn + ".pdf";
        } catch (Exception e) { return null; }
    }

    /** Per-activity detail for ONE chainage window — the black "Track Work Details" popup. */
    public List<Map<String, Object>> trackSegmentDetail(double from, double to, Object projectArg) {
        Object proj = projectArg != null ? projectArg : pickProjectFromView();
        String sql = "SELECT activity_name, component, unit, scope, rfi_id, inspection_date, from_chainage, to_chainage " +
                     "FROM " + VIEW + " WHERE project_id = ? AND structure_type = 'Track Work' " +
                     "  AND from_chainage < ? AND to_chainage > ?";
        Map<String, Map<String, Object>> byAct = new LinkedHashMap<>();
        try {
            List<Map<String, Object>> rows = jdbc.queryForList(sql, proj, to, from);
            for (Map<String, Object> r : rows) {
                String an = str(r.get("activity_name"));
                String name = trackAct(an.isEmpty() ? str(r.get("component")) : an);
                boolean hasRfi = r.get("rfi_id") != null && !String.valueOf(r.get("rfi_id")).isEmpty();
                boolean inspected = r.get("inspection_date") != null && !String.valueOf(r.get("inspection_date")).isEmpty();
                String status = !hasRfi ? "not_started" : (inspected ? "completed" : "in_progress");
                Map<String, Object> row = new HashMap<>();
                row.put("activity", name);
                row.put("fromM", toDouble(r.get("from_chainage")));
                row.put("toM", toDouble(r.get("to_chainage")));
                row.put("unit", str(r.get("unit")));
                row.put("qty", toDouble(r.get("scope")));
                row.put("rfi", str(r.get("rfi_id")));
                row.put("inspected", r.get("inspection_date") == null ? "" : String.valueOf(r.get("inspection_date")));
                row.put("status", status);
                Map<String, Object> prev = byAct.get(name);
                boolean prevDone = prev != null && prev.get("rfi") != null && !String.valueOf(prev.get("rfi")).isEmpty();
                if (prev == null || (hasRfi && !prevDone)) byAct.put(name, row);
            }
        } catch (Exception ignore) { }
        List<Map<String, Object>> out = new ArrayList<>(byAct.values());
        List<String> order = Arrays.asList(TRACK_ACTS);
        out.sort(Comparator.comparingInt(m -> {
            int i = order.indexOf(m.get("activity"));
            return i < 0 ? 99 : i;
        }));
        return out;
    }

    // ── STEP: build the full /api/p02 payload (view-only) ───────────────
    private static final long P02_TTL_MS = 5 * 60 * 1000L;  // short per-project cache to shield the shared DB
    private final java.util.concurrent.ConcurrentHashMap<String, Object[]> p02Cache = new java.util.concurrent.ConcurrentHashMap<>();
    private final java.util.concurrent.ConcurrentHashMap<String, Object> p02Locks = new java.util.concurrent.ConcurrentHashMap<>();

    public P02Response buildP02(Object projectArg) { return buildP02(projectArg, false); }

    public P02Response buildP02(Object projectArg, boolean refresh) {
        Object project = projectArg != null ? projectArg : pickProjectFromView();
        String key = String.valueOf(project);
        if (!refresh) {
            Object[] hit = p02Cache.get(key);
            if (hit != null && System.currentTimeMillis() - (Long) hit[0] < P02_TTL_MS) return (P02Response) hit[1];
        }
        // concurrent requests for the same project share one DB computation (StrictMode double-fire safe)
        synchronized (p02Locks.computeIfAbsent(key, k -> new Object())) {
            if (!refresh) {
                Object[] hit = p02Cache.get(key);
                if (hit != null && System.currentTimeMillis() - (Long) hit[0] < P02_TTL_MS) return (P02Response) hit[1];
            }
            P02Response resp = buildP02Fresh(project);
            p02Cache.put(key, new Object[]{ System.currentTimeMillis(), resp });
            return resp;
        }
    }

    private P02Response buildP02Fresh(Object project) {

        // 1. every structure: chainage, length, section, type
        List<Map<String, Object>> srows = jdbc.queryForList(
                "SELECT structure, MAX(structure_type) AS structure_type, " +
                "       MIN(from_chainage) AS fromm, MAX(to_chainage) AS tom, " +
                "       MAX(structure_length) AS len, MAX(section) AS section " +
                "FROM " + extract.activeView() + " " +
                "WHERE structure_type NOT IN ('Earthwork','Blanketing','Track Work','Track Supply','Stations') AND project_id = ? " +
                "GROUP BY structure " +
                "ORDER BY MIN(from_chainage), structure", project);

        // 2. component detail per structure (geometry + part list)
        List<Map<String, Object>> crows = jdbc.queryForList(
                "SELECT structure, component, component_id " +
                "FROM " + extract.activeView() + " " +
                "WHERE component IS NOT NULL AND structure_type NOT IN ('Earthwork','Blanketing','Track Work','Track Supply','Stations') AND project_id = ?", project);
        Map<String, List<String[]>> comp = new LinkedHashMap<>();
        for (Map<String, Object> r : crows) {
            String st = str(r.get("structure"));
            comp.computeIfAbsent(st, k -> new ArrayList<>())
                .add(new String[]{str(r.get("component")), str(r.get("component_id"))});
        }

        // 2b. WEIGHTAGE-BASED progress from dbo.vw_work_actual_data (the official PMIS formula):
        //       component level = SUM(component_per), element level = SUM(component_id_per),
        //       bridge overall  = SUM(structure_per).  All are pre-weighted 0..1 fractions, so the
        //     3D colours and the "Bridge %" match PMIS's weighted roll-up (not a raw qty average).
        //     The elements map holds BOTH component and element (component_id) names so the viewer
        //     can colour by whichever ROLE2ELEM candidate matches; "__overall" carries the bridge %.
        Map<String, Map<String, Double>> progByStruct = new LinkedHashMap<>();
        Map<String, Double> overallByStruct = new HashMap<>();
        List<Map<String, Object>> prows = jdbc.queryForList(
                "SELECT structure, component, component_id, " +
                "       COALESCE(component_per,0) AS comp_per, COALESCE(component_id_per,0) AS el_per, COALESCE(structure_per,0) AS str_per " +
                "FROM dbo.vw_work_actual_data " +
                "WHERE project_id = ? AND structure_type NOT IN ('Earthwork','Blanketing','Track Work','Track Supply','Stations')", project);
        for (Map<String, Object> r : prows) {
            String st = str(r.get("structure"));
            String cmp = str(r.get("component"));
            String cid = str(r.get("component_id"));
            Double cpD = toDouble(r.get("comp_per")), epD = toDouble(r.get("el_per")), spD = toDouble(r.get("str_per"));
            double cp = cpD != null ? cpD : 0.0, ep = epD != null ? epD : 0.0, sp = spD != null ? spD : 0.0;
            Map<String, Double> m = progByStruct.computeIfAbsent(st, k -> new LinkedHashMap<>());
            if (cmp != null && !cmp.isEmpty()) m.merge(cmp, cp, Double::sum);                       // component-level %
            if (cid != null && !cid.isEmpty() && !cid.equals(cmp)) m.merge(cid, ep, Double::sum);   // element-level %
            overallByStruct.merge(st, sp, Double::sum);                                             // bridge overall %
        }
        for (Map.Entry<String, Double> e : overallByStruct.entrySet())
            progByStruct.computeIfAbsent(e.getKey(), k -> new LinkedHashMap<>())
                        .put("__overall", Math.max(0.0, Math.min(1.0, e.getValue())));

        // 3. build only what the view has enough data for; the rest = data incomplete (hidden)
        List<FormationStructureDTO> bridges = new ArrayList<>();
        List<IncompleteStructure> incomplete = new ArrayList<>();
        LinkedHashSet<String> viewSections = new LinkedHashSet<>();
        for (Map<String, Object> r : srows) {
            String st = str(r.get("structure"));
            String cls = str(r.get("structure_type"));
            String sec = (String) r.get("section");
            if (sec != null && !sec.isEmpty()) viewSections.add(sec);
            String ptype = parenContents(st);
            List<String[]> rows = comp.get(st);
            Double length = toDouble(r.get("len"));
            Double fromM = toDouble(r.get("fromm"));
            Double toM = toDouble(r.get("tom"));
            Geometry geom = geomFromView(ptype, rows, length);
            if (fromM == null) {
                // no chainage at all -> can't place it; keep it hidden
                incomplete.add(new IncompleteStructure(st, ptype, cls, "no chainage in view"));
                continue;
            }
            if (geom == null) {
                // has a chainage but the view has no component/parts (e.g. RCC box culverts, RUBs):
                // show it anyway as a simple default marker instead of hiding it
                geom = new Geometry();
            }
            FormationStructureDTO o = new FormationStructureDTO();
            o.structure = st;
            o.cls = cls;
            o.type = ptype;
            o.section = sec;
            o.length = length;
            o.fromM = fromM;
            o.toM = toM != null ? toM : fromM;
            o.structPct = Math.max(0.0, Math.min(1.0, overallByStruct.getOrDefault(st, 0.0)));   // weighted bridge % (SUM structure_per)
            Map<String, Double> progEl = progByStruct.get(st);
            if (progEl != null && !progEl.isEmpty()) o.elements = progEl;
            o.spans = geom.spans;
            o.piers = geom.piers;
            o.supports = geom.supports;
            o.cells = geom.cells;
            o.spanLen = geom.spanLen;
            o.cellW = geom.cellW;
            o.cellH = geom.cellH;
            // No progress column in the view yet -> keep parts/elements EMPTY so the
            // 3D/2D show ALL built parts (a non-empty list would trigger the
            // viewer's omit-guard). Repopulate with real progress once the view has it.
            bridges.add(o);
        }

        // schedule dates (expected/actual start+finish) rolled up per structure from dbo.activities_view
        try {
            List<Map<String, Object>> drows = jdbc.queryForList(
                    "SELECT structure, MIN(expected_start) es, MAX(expected_finish) ef, " +
                    "       MIN(actual_start) ast, MAX(actual_finish) aft " +
                    "FROM dbo.activities_view GROUP BY structure");
            Map<String, String[]> dmap = new HashMap<>();
            for (Map<String, Object> r : drows) {
                dmap.put(str(r.get("structure")), new String[]{
                        dstr(r.get("es")), dstr(r.get("ef")), dstr(r.get("ast")), dstr(r.get("aft")) });
            }
            for (FormationStructureDTO o : bridges) {
                String[] d = dmap.get(o.structure);
                if (d != null) { o.expStart = d[0]; o.expFinish = d[1]; o.actStart = d[2]; o.actFinish = d[3]; }
            }
        } catch (Exception ignore) { /* activities_view absent / no dates yet */ }

        P02Response resp = new P02Response();
        resp.project = project;
        resp.source = "SWR \u00b7 view";
        resp.progressError = null;
        resp.bridges = bridges;
        resp.earthwork = earthworkFromView(project);
        resp.incomplete = incomplete;
        resp.incompleteCount = incomplete.size();
        List<String> sections = new ArrayList<>(viewSections);
        Collections.sort(sections);
        resp.sections = sections;
        return resp;
    }

    /** No caching: every call runs the full build fresh against the live view. */
    public P02Response buildP02Cached(boolean force) {
        return buildP02(null);
    }

    // ── flat-list endpoints (bridges.html / BridgeList.jsx) ─────────────
    // SWR has no dbo.component_scurve, so these are built from the SAME
    // view-derived structure list as /api/p02 (element-level %, not dated series).
    private List<FormationStructureDTO> allStructures() {
        return buildP02Cached(false).bridges;
    }

    public List<BridgeSummary> apiBridges() {
        Object project = pickProjectFromView();
        List<FormationStructureDTO> structs = allStructures();
        List<BridgeSummary> out = new ArrayList<>();
        int i = 1;
        for (FormationStructureDTO o : structs) {
            BridgeSummary b = new BridgeSummary();
            b.id = i++;
            b.s = o.structure;
            b.name = o.structure;
            b.type = o.type == null ? "" : o.type;
            b.cls = o.cls == null ? "" : o.cls;
            b.proj = project;
            b.ncomp = o.elements.size();
            b.pct = o.structPct;
            out.add(b);
        }
        return out;
    }

    public BridgeSummary.Detail apiBridge(String name) {
        Object project = pickProjectFromView();
        FormationStructureDTO o = allStructures().stream().filter(s -> Objects.equals(s.structure, name)).findFirst().orElse(null);
        if (o == null) return null;
        BridgeSummary.Detail d = new BridgeSummary.Detail();
        d.structure = name;
        d.type = o.type == null ? "" : o.type;
        d.cls = o.cls == null ? "" : o.cls;
        d.project = project;
        List<String> elKeys = new ArrayList<>(o.elements.keySet());
        Collections.sort(elKeys);
        for (String el : elKeys) {
            BridgeSummary.ComponentSeries cs = new BridgeSummary.ComponentSeries();
            cs.component = el;
            cs.series.add(new BridgeSummary.SeriesPoint("current", o.elements.get(el)));
            d.components.add(cs);
        }
        return d;
    }

    // ── small helpers ────────────────────────────────────────────────
    private static String parenContents(String name) {
        if (name == null) return "";
        Matcher m = Pattern.compile("\\(([^)]+)\\)").matcher(name);
        return m.find() ? m.group(1).trim() : "";
    }

    private static Double toDouble(Object o) {
        if (o == null) return null;
        if (o instanceof Number n) return n.doubleValue();
        try { return Double.parseDouble(String.valueOf(o)); } catch (Exception e) { return null; }
    }

    private static double toDoubleOr0(Object o) {
        Double d = toDouble(o);
        return d == null ? 0.0 : d;
    }

    private static String str(Object o) { return o == null ? "" : String.valueOf(o); }

    /** Date -> ISO "yyyy-MM-dd" string (what the React viewer's fmtD expects), or null. */
    private static String dstr(Object o) { return o == null ? null : String.valueOf(o); }

    /** Every RFI for a whole bridge, keyed by structure name (name -> structure_id -> rfi_data). */
    public List<Map<String, Object>> bridgeRfis(String structureName) {
        String sql =
            "SELECT r.rfi_id AS \"rfiId\", r.component AS component, r.element AS element, " +
            "       r.activity AS activity, r.status AS status, r.type_of_rfi AS type, " +
            "       to_char(r.date_of_inspection,'YYYY-MM-DD') AS inspection, to_char(r.date_of_submission,'YYYY-MM-DD') AS submission " +
            "FROM rfi_data r JOIN structure s ON r.structure = s.structure_id::text " +
            "WHERE s.structure = ? AND r.deleted_at IS NULL " +
            "ORDER BY r.component NULLS LAST, r.element NULLS LAST, r.rfi_id";
        return jdbc.queryForList(sql, structureName);
    }

    /** Earthwork payments: scope + completed (upto last month + this month) per work_type/milestone. */
    public Map<String, Object> earthworkPayments(Object project) {
        Object p = project != null ? project : pickProjectFromView();
        List<Map<String, Object>> raw = jdbc.queryForList(
            "SELECT work_type AS \"workType\", milestone, MAX(unit) AS unit, " +
            "ROUND(SUM(scope)::numeric, 2) AS scope, " +
            "ROUND(SUM(COALESCE(completed_upto_last_month,0) + COALESCE(completed_this_month,0))::numeric, 2) AS completed " +
            "FROM vw_earthwork_payments WHERE project_id = ? " +
            "GROUP BY work_type, milestone", p);
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("rows", raw);
        return out;
    }

    /** Stations for a project (structure_type='Stations'): name, chainage, overall %. */
    public List<Map<String, Object>> stations(Object project) {
        Object p = project != null ? project : pickProjectFromView();
        return jdbc.queryForList(
            "SELECT structure, MIN(from_chainage) AS \"fromM\", MAX(to_chainage) AS \"toM\", " +
            "MAX(section) AS section, " +
            "ROUND((100.0 * SUM(COALESCE(completed,0)) / NULLIF(SUM(scope),0))::numeric, 0) AS pct " +
            "FROM " + VIEW + " WHERE structure_type = 'Stations' AND project_id = ? " +
            "GROUP BY structure ORDER BY MIN(from_chainage)", p);
    }

    /** Full nested station data (station -> component -> component_id -> activities) for the 2D station map. */
    @SuppressWarnings("unchecked")
    public Map<String, Object> stationDetail(Object project) {
        Object p = project != null ? project : pickProjectFromView();
        // Station RFIs are NOT carried by VIEW: its rfi link covers only earthwork/blanketing, so every
        // 'Stations' row comes through with rfi_id = NULL and the map can never light up from RFIs.
        // Pull station RFIs straight from the RFI source and match on task_code, which the rfi_id encodes
        // (RFI_W_<task_code>_NNNN) — the same "resolve RFIs directly" approach the bridge viewer uses.
        // Prefer an inspected RFI per task_code so a signed-off activity reads as done.
        List<Map<String, Object>> rows = jdbc.queryForList(
            "SELECT v.structure, v.component, v.component_id, v.activity_name, v.from_chainage, v.to_chainage, v.section, " +
            "COALESCE(v.scope,0) AS scope, v.weightage, v.unit, v.completed, rf.rfi_id, rf.inspection_date " +
            "FROM " + VIEW + " v " +
            "LEFT JOIN ( " +
            "  SELECT regexp_replace(regexp_replace(rfi_id, '^RFI_[A-Za-z]+_', ''), '_[0-9]+$', '') AS tc, " +
            "         (array_agg(rfi_id ORDER BY (inspection_date IS NOT NULL) DESC, rfi_id DESC))[1] AS rfi_id, " +
            "         max(inspection_date) AS inspection_date " +
            "  FROM dbo.vw_rfi_stripchart WHERE structure_type = 'Stations' GROUP BY 1 " +
            ") rf ON rf.tc = v.task_code " +
            "WHERE v.structure_type = 'Stations' AND v.project_id = ? " +
            "ORDER BY v.structure, v.component, v.component_id", p);

        LinkedHashMap<String, Map<String, Object>> stations = new LinkedHashMap<>();
        for (Map<String, Object> r : rows) {
            String st = str(r.get("structure")), comp = str(r.get("component")), sub = str(r.get("component_id"));
            boolean hasRfi = r.get("rfi_id") != null && !str(r.get("rfi_id")).isBlank();
            boolean inspected = r.get("inspection_date") != null && !str(r.get("inspection_date")).isBlank();
            String status = (hasRfi && inspected) ? "completed" : (hasRfi ? "in_progress" : "not_started");
            double pct = status.equals("completed") ? 100.0 : (status.equals("in_progress") ? 50.0 : 0.0);
            Map<String, Object> act = new LinkedHashMap<>();
            act.put("name", str(r.get("activity_name"))); act.put("status", status); act.put("pct", pct);
            act.put("unit", str(r.get("unit")));
            Double wt = toDouble(r.get("weightage")); act.put("weightage", wt != null ? wt : 0.0);
            act.put("rfi", str(r.get("rfi_id"))); act.put("inspected", str(r.get("inspection_date")));

            Map<String, Object> s = stations.get(st);
            if (s == null) {
                s = new LinkedHashMap<>();
                s.put("name", st); s.put("fromM", toDouble(r.get("from_chainage")));
                s.put("toM", toDouble(r.get("to_chainage"))); s.put("section", str(r.get("section")));
                s.put("_c", new LinkedHashMap<String, Map<String, Object>>());
                stations.put(st, s);
            }
            Map<String, Map<String, Object>> cmap = (Map<String, Map<String, Object>>) s.get("_c");
            Map<String, Object> c = cmap.get(comp);
            if (c == null) { c = new LinkedHashMap<>(); c.put("name", comp); c.put("_s", new LinkedHashMap<String, Map<String, Object>>()); cmap.put(comp, c); }
            Map<String, Map<String, Object>> smap = (Map<String, Map<String, Object>>) c.get("_s");
            Map<String, Object> subO = smap.get(sub);
            if (subO == null) { subO = new LinkedHashMap<>(); subO.put("name", sub); subO.put("activities", new ArrayList<Map<String, Object>>()); smap.put(sub, subO); }
            ((List<Map<String, Object>>) subO.get("activities")).add(act);
        }

        List<Map<String, Object>> out = new ArrayList<>();
        for (Map<String, Object> s : stations.values()) {
            Map<String, Map<String, Object>> cmap = (Map<String, Map<String, Object>>) s.remove("_c");
            List<Map<String, Object>> comps = new ArrayList<>();
            double stSum = 0; int stN = 0;
            for (Map<String, Object> c : cmap.values()) {
                Map<String, Map<String, Object>> smap = (Map<String, Map<String, Object>>) c.remove("_s");
                List<Map<String, Object>> subs = new ArrayList<>();
                double cSum = 0; int cN = 0;
                for (Map<String, Object> subO : smap.values()) {
                    List<Map<String, Object>> acts = (List<Map<String, Object>>) subO.get("activities");
                    double aSum = 0; for (Map<String, Object> a : acts) aSum += (double) a.get("pct");
                    subO.put("pct", acts.isEmpty() ? 0.0 : Math.round(aSum / acts.size() * 10.0) / 10.0);
                    cSum += aSum; cN += acts.size(); subs.add(subO);
                }
                c.put("pct", cN == 0 ? 0.0 : Math.round(cSum / cN * 10.0) / 10.0); c.put("subs", subs);
                stSum += cSum; stN += cN; comps.add(c);
            }
            s.put("overallPct", stN == 0 ? 0.0 : Math.round(stSum / stN * 10.0) / 10.0);
            s.put("components", comps);
            out.add(s);
        }
        Map<String, Object> resp = new LinkedHashMap<>();
        resp.put("project", p); resp.put("stations", out);
        return resp;
    }

}