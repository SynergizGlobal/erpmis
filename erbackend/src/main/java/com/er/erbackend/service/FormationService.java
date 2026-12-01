package com.er.erbackend.service;

import com.er.erbackend.DTO.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Java port of the updated run/serve_swr.py. VIEW-ONLY: everything (bridges,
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

    // simple one-shot caches, same as Python's module-level globals
    private volatile Object cachedTableProject; // dbo.structure-based pick, used only as the earthwork fallback (mirrors pick_project())
    private volatile String cachedProgCol = "__unset__"; // "__unset__" = not probed yet, null = probed and none found

    // in-memory cache of the whole /api/p02 payload: buildP02() fires ~5 remote queries + heavy
    // earthwork reconciliation, and the data changes slowly, so cache it. Normal loads are then
    // instant; a ⟳ Reload (refresh=true) or the TTL backstop re-queries the live DB.
    private volatile P02Response cachedP02;        // last assembled default (project=null) payload
    private volatile long cachedP02At = 0L;        // when it was built (epoch ms)
    private static final long P02_TTL_MS = 300_000L; // 5-min auto-expiry so it can't go stale forever

    @Autowired
    public FormationService(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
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
     *   pct = done / depth   (e.g. 16 of 39 = 41%). Java port of serve_swr._earthwork_from_view().
     */
    List<EarthworkStretch> earthworkFromView(Object project) {
        Object proj = project != null ? project : pickProjectFromStructureTable();
        String sql = "SELECT CASE WHEN structure_type='Blanketing' THEN 'blanket' " +
                "            WHEN component ILIKE '%cut%' THEN 'cut' ELSE 'fill' END AS kind, " +
                "       from_chainage AS a, to_chainage AS b, activity_name AS act, " +
                "       COALESCE(scope,0) AS scope, rfi_id AS rfi " +
                "FROM " + VIEW + " " +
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
    public List<SegmentRow> segmentDetail(double from, double to, String kind) {
        Object proj = pickProjectFromStructureTable();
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

    // ── STEP: build the full /api/p02 payload (view-only) ───────────────
    public P02Response buildP02(Object projectArg) {
        Object project = projectArg != null ? projectArg : pickProjectFromView();

        // 1. every structure: chainage, length, section, type
        List<Map<String, Object>> srows = jdbc.queryForList(
                "SELECT structure, MAX(structure_type) AS structure_type, " +
                "       MIN(from_chainage) AS fromm, MAX(to_chainage) AS tom, " +
                "       MAX(structure_length) AS len, MAX(section) AS section " +
                "FROM " + VIEW + " " +
                "WHERE structure_type NOT IN ('Earthwork','Blanketing') " +
                "GROUP BY structure " +
                "ORDER BY MIN(from_chainage), structure");

        // 2. component detail per structure (geometry + part list)
        List<Map<String, Object>> crows = jdbc.queryForList(
                "SELECT structure, component, component_id " +
                "FROM " + VIEW + " " +
                "WHERE component IS NOT NULL AND structure_type NOT IN ('Earthwork','Blanketing')");
        Map<String, List<String[]>> comp = new LinkedHashMap<>();
        for (Map<String, Object> r : crows) {
            String st = str(r.get("structure"));
            comp.computeIfAbsent(st, k -> new ArrayList<>())
                .add(new String[]{str(r.get("component")), str(r.get("component_id"))});
        }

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
            if (geom == null || fromM == null) {
                incomplete.add(new IncompleteStructure(st, ptype, cls,
                        fromM == null ? "no chainage in view" : "no component detail in view"));
                continue;
            }
            FormationStructureDTO o = new FormationStructureDTO();
            o.structure = st;
            o.cls = cls;
            o.type = ptype;
            o.section = sec;
            o.length = length;
            o.fromM = fromM;
            o.toM = toM != null ? toM : fromM;
            o.structPct = 0.0;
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

    /** Cached default (project=null) payload. Normal loads reuse the cache (instant); force=true
     *  (⟳ Reload) or an expired TTL re-queries the live DB. Mirrors the prototype's build_p02_cached(). */
    public P02Response buildP02Cached(boolean force) {
        long now = System.currentTimeMillis();
        P02Response c = cachedP02;
        if (!force && c != null && (now - cachedP02At) < P02_TTL_MS) return c;
        P02Response fresh = buildP02(null);
        cachedP02 = fresh;
        cachedP02At = now;
        return fresh;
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
}
