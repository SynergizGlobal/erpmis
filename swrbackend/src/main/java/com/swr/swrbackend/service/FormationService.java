package com.swr.swrbackend.service;

import com.swr.swrbackend.DTO.*;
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
     * Earthwork + blanketing from the view - the single source build_p02() uses.
     * One row per 25 m segment x kind (cut / fill / blanket), carrying the real
     * layer count, quantity, and % done (scope-weighted). pct is 0 until a
     * progress column exists on the view.
     */
    List<EarthworkStretch> earthworkFromView(Object project) {
        Object proj = project != null ? project : pickProjectFromStructureTable();
        String pcol = viewProgCol();
        String pexpr = pcol != null
                ? String.format(", CASE WHEN SUM(scope) > 0 THEN SUM(scope * COALESCE(\"%s\", 0)) / SUM(scope) ELSE 0 END AS pct", pcol)
                : ", 0 AS pct";
        String sql = "SELECT CASE WHEN structure_type = 'Blanketing' THEN 'blanket' " +
                "            WHEN component ILIKE '%cut%'       THEN 'cut' " +
                "            ELSE 'fill' END                       AS kind, " +
                "       from_chainage AS a, to_chainage AS b, " +
                "       COUNT(DISTINCT activity_name)              AS layers, " +
                "       SUM(scope)                                 AS qty" + pexpr + " " +
                "FROM " + VIEW + " " +
                "WHERE structure_type IN ('Earthwork','Blanketing') " +
                "  AND from_chainage IS NOT NULL AND project_id = ? " +
                "GROUP BY 1, from_chainage, to_chainage " +
                "ORDER BY from_chainage";
        List<EarthworkStretch> out = new ArrayList<>();
        try {
            List<Map<String, Object>> rows = jdbc.queryForList(sql, proj);
            for (Map<String, Object> r : rows) {
                Double a = toDouble(r.get("a")), b = toDouble(r.get("b"));
                if (a == null || b == null) continue;
                int layers = r.get("layers") == null ? 0 : ((Number) r.get("layers")).intValue();
                double qty = Math.round(toDoubleOr0(r.get("qty")) * 10) / 10.0;
                out.add(new EarthworkStretch((String) r.get("kind"), a, b, layers, qty, normPct(r.get("pct"))));
            }
        } catch (Exception e) {
            return new ArrayList<>();
        }
        return out;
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

    // ── flat-list endpoints (bridges.html / BridgeList.jsx) ─────────────
    // SWR has no dbo.component_scurve, so these are built from the SAME
    // view-derived structure list as /api/p02 (element-level %, not dated series).
    private List<FormationStructureDTO> allStructures() {
        return buildP02(null).bridges;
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
}
