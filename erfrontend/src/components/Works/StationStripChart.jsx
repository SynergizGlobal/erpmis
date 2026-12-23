import React, { useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import Dashboard from "../Dashboard/Dashboard";
import { usePageTitle } from "../../context/PageTitleContext";
import { getStationDetail, openRfiDoc } from "../Formation/services/formationService";

/* ───────── 2D station map render (ported verbatim from the standalone station-map) ───────── */
const GREEN = "#16A34A", ORANGE = "#E67E22", REMAIN = "#E6EBF1", BORD = "#C7D0DA", RAIL = "#8a97a3", SLEEPER = "#aeb8c3", BALLAST = "#dde3ea";
const FLOOR_ROOMS = {
  "Ground Floor": ["Booking Area", "Waiting Hall", "Station Manager Office", "Rest Rooms", "Store Room", "Record Room"],
  "First Floor": ["Equipment Room", "Interlocking cum Axle Counter Room", "IPS Room", "Battery Room", "Electrical Switch Room", "Tele Equipment Room"],
};
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const statusOf = (p) => (p >= 99.95 ? "Completed" : p > 0 ? "In Progress" : "Not Started");
function fracs(node) {
  if (!node) return { g: 0, o: 0 };
  const acts = node.activities ? node.activities : (node.subs || []).flatMap((s) => s.activities || []);
  let g = 0, o = 0, tot = 0;
  acts.forEach((a) => { const w = a.weightage || 1; tot += w; if (a.status === "completed") g += w; else if (a.status === "in_progress") o += w; });
  return tot ? { g: g / tot, o: o / tot } : { g: 0, o: 0 };
}
const findComp = (comps, frag) => comps.find((c) => c.name.toLowerCase().includes(frag.toLowerCase()));
function label(cx, cy, text) {
  const w = Math.max(80, text.length * 7 + 16);
  return `<rect x="${cx - w / 2}" y="${cy - 11}" width="${w}" height="22" rx="5" fill="#fff" stroke="#dbe3ec" opacity="0.96"/>` +
    `<text x="${cx}" y="${cy + 4}" text-anchor="middle" font-size="12" font-weight="800" fill="#1f2d3d">${esc(text)}</text>`;
}
function bar(x, y, w, h, name, comp) {
  if (!comp) return "";
  const { g, o } = fracs(comp), pct = Math.round(comp.pct || 0);
  let s = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="${REMAIN}" stroke="${BORD}" stroke-width="1.2"/>`;
  if (g > 0) s += `<rect x="${x}" y="${y}" width="${w * g}" height="${h}" rx="6" fill="${GREEN}"/>`;
  if (o > 0) s += `<rect x="${x + w * g}" y="${y}" width="${w * o}" height="${h}" fill="${ORANGE}"/>`;
  return s + label(x + w / 2, y + h / 2, `${name}  ${pct}%`);
}
function track(x0, x1, yTop, h) {
  let sl = ""; for (let x = x0; x <= x1; x += 12) sl += `<rect x="${x}" y="${yTop + 3}" width="4" height="${h - 6}" fill="${SLEEPER}"/>`;
  return `<rect x="${x0}" y="${yTop}" width="${x1 - x0}" height="${h}" fill="${BALLAST}"/>` + sl +
    `<line x1="${x0}" y1="${yTop + 7}" x2="${x1}" y2="${yTop + 7}" stroke="${RAIL}" stroke-width="2.2"/>` +
    `<line x1="${x0}" y1="${yTop + h - 7}" x2="${x1}" y2="${yTop + h - 7}" stroke="${RAIL}" stroke-width="2.2"/>`;
}
function crossing(x, y, w, h, name, comp) {
  if (!comp) return "";
  const { g } = fracs(comp), pct = Math.round(comp.pct || 0);
  let rungs = ""; for (let yy = y + 8; yy < y + h - 8; yy += 12) rungs += `<line x1="${x + 3}" y1="${yy}" x2="${x + w - 3}" y2="${yy}" stroke="${BORD}" stroke-width="1.3"/>`;
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="#eef2f6" stroke="${BORD}" stroke-width="1.3"/>` +
    (g > 0 ? `<rect x="${x}" y="${y + h * (1 - g)}" width="${w}" height="${h * g}" rx="4" fill="${GREEN}" opacity="0.85"/>` : "") + rungs +
    `<rect x="${x - 18}" y="${y + 9}" width="${w + 36}" height="22" rx="5" fill="#fff" stroke="#dbe3ec"/>` +
    `<text x="${x + w / 2}" y="${y + 24}" text-anchor="middle" font-size="11" font-weight="800" fill="#1f2d3d">${esc(name)} ${pct}%</text>`;
}
function sitePlan(comps) {
  const W = 960, px0 = 56, pW = 700, h = 44, trackH = 70;
  const plats = comps.filter((c) => /platform/i.test(c.name) && !/goods/i.test(c.name))
    .map((c) => ({ c, n: parseInt((c.name.match(/\d+/) || ["99"])[0], 10) })).sort((a, b) => b.n - a.n);
  let els = ""; let y = 24; const platTop = y;
  plats.forEach((p, i) => { els += bar(px0, y, pW, h, p.c.name, p.c); y += h; if (i < plats.length - 1) { els += track(px0 - 6, px0 + pW + 90, y + 6, trackH - 12); y += trackH; } });
  const platBottom = y;
  const subway = findComp(comps, "Subway"), goods = findComp(comps, "Goods Platform");
  if (goods) { y += 8; els += bar(px0, y, pW * 0.66, 34, "Goods Platform", goods); y += 34; }
  y += 12;
  els += bar(300, y, 300, 42, "Station Building", findComp(comps, "Station Building")); y += 48;
  els += bar(342, y, 216, 28, "Circulating Area", findComp(comps, "Circulating Area")); y += 44;
  const roadY = y; y += 56;
  const staff = comps.filter((c) => /staff quarters|rest house/i.test(c.name));
  const staffY = y; if (staff.length) y += 32;
  const H = y + 10;
  const bw = findComp(comps, "Boundary Wall");
  let out = `<svg viewBox="0 0 ${W} ${H}" style="background:#f6f9fc;border-radius:10px">`;
  if (bw) out += `<rect x="30" y="14" width="${W - 60}" height="${platBottom + 86}" rx="8" fill="none" stroke="${fracs(bw).g > 0 ? GREEN : BORD}" stroke-width="2.5"/>`;
  out += els;
  out += crossing(px0 + pW + 36, platTop, 44, platBottom - platTop, "Subway", subway);
  const ar = findComp(comps, "Approach Road");
  if (ar) {
    const { g, o } = fracs(ar), pct = Math.round(ar.pct || 0);
    out += `<rect x="30" y="${roadY}" width="${W - 60}" height="46" rx="6" fill="${REMAIN}" stroke="${BORD}"/>`;
    if (g > 0) out += `<rect x="30" y="${roadY}" width="${(W - 60) * g}" height="46" rx="6" fill="${GREEN}"/>`;
    if (o > 0) out += `<rect x="${30 + (W - 60) * g}" y="${roadY}" width="${(W - 60) * o}" height="46" fill="${ORANGE}"/>`;
    out += `<line x1="44" y1="${roadY + 23}" x2="${W - 44}" y2="${roadY + 23}" stroke="#e0b445" stroke-width="2.5" stroke-dasharray="22 16"/>`;
    out += label(W / 2, roadY + 23, `Approach Road  ${pct}%`);
  }
  staff.forEach((c, i) => { out += bar(40 + i * 150, staffY, 140, 30, c.name.replace("Staff Quarters ", "SQ "), c); });
  return out + "</svg>";
}
function floorRooms(floor, building, rooms) {
  const names = FLOOR_ROOMS[floor];
  const fsub = building && building.subs.find((s) => s.name === floor);
  const fp = Math.round((fsub && fsub.pct) || 0);
  if (!names) {
    return `<svg viewBox="0 0 960 90" style="background:#f6f9fc;border-radius:10px">` +
      bar(30, 18, 900, 54, floor, { name: floor, pct: fp, activities: (fsub && fsub.activities) || [] }) + `</svg>`;
  }
  const roomSub = (n) => rooms && rooms.subs.find((s) => s.name.toLowerCase() === n.toLowerCase());
  let out = `<svg viewBox="0 0 960 280" style="background:#f6f9fc;border-radius:10px">` +
    `<rect x="24" y="16" width="912" height="250" rx="8" fill="none" stroke="${BORD}" stroke-width="2"/>` +
    `<rect x="34" y="130" width="892" height="24" fill="#eef2f6"/>` +
    `<text x="480" y="147" text-anchor="middle" font-size="11" font-weight="700" fill="#9aa7b3">C O R R I D O R</text>`;
  names.forEach((rn, i) => { const top = i < 3, c = i % 3, w = 286, x = 36 + c * (w + 14), yy = top ? 28 : 162; out += bar(x, yy, w, 92, rn, roomSub(rn) || { name: rn, pct: 0, activities: [] }); });
  return out + "</svg>";
}
function foundation(building) {
  const c = building && building.subs.find((s) => s.name === "Foundation");
  const acts = (c && c.activities) ? c.activities : [];
  const find = (f) => acts.find((a) => a.name.toLowerCase().includes(f));
  const exc = find("excav"), foot = find("foot"), col = find("column"), tie = find("tie");
  const scol = (a) => (!a ? REMAIN : a.status === "completed" ? GREEN : a.status === "in_progress" ? ORANGE : REMAIN);
  const ap = (a) => (a ? Math.round(a.pct || 0) : 0);
  const W = 960, grade = 74, n = 5, padW = 92, colW = 26, padH = 24, colTop = 98, padY = 150;
  const gap = (W - 120 - padW) / (n - 1);
  let out = `<svg viewBox="0 0 ${W} 210" style="background:#f6f9fc;border-radius:10px">`;
  out += `<rect x="0" y="${grade}" width="${W}" height="${210 - grade}" fill="#efe7db"/>`;
  for (let i = 0; i < 4; i++) out += `<line x1="0" y1="${grade + 16 + i * 22}" x2="${W}" y2="${grade + 8 + i * 22}" stroke="#e0d4c2" stroke-width="2"/>`;
  out += `<line x1="0" y1="${grade}" x2="${W}" y2="${grade}" stroke="#8a97a3" stroke-width="2"/>`;
  out += `<text x="${W - 8}" y="${grade - 5}" text-anchor="end" font-size="10" fill="#8a97a3" font-weight="700">GROUND LEVEL</text>`;
  const px0 = 60, px1 = 60 + (n - 1) * gap + padW;
  out += `<rect x="${px0 - 16}" y="${grade}" width="${px1 - px0 + 32}" height="${padY + padH + 6 - grade}" fill="none" stroke="${scol(exc) === REMAIN ? "#b9a88a" : scol(exc)}" stroke-width="4" stroke-dasharray="8 4"/>`;
  out += `<rect x="${px0}" y="${colTop - 16}" width="${px1 - px0}" height="16" rx="3" fill="${scol(tie)}" stroke="${BORD}"/>`;
  out += `<rect x="${px0}" y="${padY}" width="${px1 - px0}" height="${padH}" rx="3" fill="${scol(foot)}" stroke="${BORD}"/>`;
  for (let i = 0; i < n; i++) { const px = 60 + i * gap, cx = px + padW / 2 - colW / 2; out += `<rect x="${cx}" y="${colTop}" width="${colW}" height="${padY - colTop}" fill="${scol(col)}" stroke="${BORD}"/>`; }
  const lab = (x, y, t, a) => `<text x="${x}" y="${y}" font-size="10.5" font-weight="700" fill="#3a4654">${t} · ${ap(a)}%</text>`;
  out += lab(px1 + 8, colTop - 4, "Tie beams", tie);
  out += lab(px1 + 8, (colTop + padY) / 2, "Columns", col);
  out += lab(px1 + 8, padY + 16, "Footing (raft)", foot);
  out += lab(8, grade + 20, "Excavation", exc);
  return out + "</svg>";
}
const legend =
  `<span class="legend"><span><i style="background:${GREEN}"></i>Completed</span>` +
  `<span><i style="background:${ORANGE}"></i>In Progress</span>` +
  `<span><i style="background:${REMAIN};border:1px solid ${BORD}"></i>Not Started</span></span>`;

function renderStationHTML(st) {
  const comps = st.components || [];
  const building = findComp(comps, "Station Building"), rooms = findComp(comps, "Station Rooms");
  const hasFloor = (f) => !!(building && building.subs.find((s) => s.name === f));
  const bn = esc((building && building.name) || "Station Building");
  let html = `<div class="card"><div class="ch"><span>Site Plan — ground level</span>${legend}</div>${sitePlan(comps)}</div>`;
  ["Second Floor", "First Floor", "Ground Floor"].filter(hasFloor).forEach((f) => {
    html += `<div class="card"><div class="ch"><span>${bn} — ${f}</span>${legend}</div>${floorRooms(f, building, rooms)}</div>`;
  });
  if (hasFloor("Roof")) html += `<div class="card"><div class="ch"><span>${bn} — Roof</span>${legend}</div>${floorRooms("Roof", building, rooms)}</div>`;
  if (hasFloor("Foundation")) {
    const fp = Math.round((building.subs.find((s) => s.name === "Foundation").pct) || 0);
    html += `<div class="card"><div class="ch"><span>Foundation — footing (raft) &amp; columns · ${statusOf(fp)} (${fp}%)</span>${legend}</div>${foundation(building)}</div>`;
  }
  return html;
}

const CSS = `
.stn2d{ color:#1f2937; font-family:Roboto,'Segoe UI',system-ui,sans-serif; }
.stn2d .card{ background:#fff; border:1px solid #dbe3ec; border-radius:12px; padding:14px; box-shadow:0 1px 2px rgba(15,23,42,.04); margin-top:14px; }
.stn2d .ch{ display:flex; align-items:center; justify-content:space-between; gap:10px; font-weight:700; font-size:14px; color:#1e3a5f; margin-bottom:10px; flex-wrap:wrap; }
.stn2d .legend{ display:flex; gap:14px; align-items:center; font-size:11px; color:#475569; font-weight:600; }
.stn2d .legend i{ width:14px; height:10px; border-radius:2px; display:inline-block; margin-right:5px; vertical-align:middle; }
.stn2d svg{ width:100%; height:auto; display:block; }
.stn2d svg text{ pointer-events:none; }
`;

/* ───────── page ───────── */
export default function StationStripChart() {
  const { saveRouteTitle } = usePageTitle();
  const location = useLocation();
  const [projectId, setProjectId] = useState(null);
  const [stations, setStations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    const segments = location.pathname.split("/").filter(Boolean);
    const last = segments[segments.length - 1];
    const projectName = sessionStorage.getItem("projectName");
    const id = last && last !== "station-strip-chart" ? last : sessionStorage.getItem("projectId");
    if (id) { setProjectId(id); sessionStorage.setItem("projectId", id); }
    saveRouteTitle(location.pathname, id ? `Station Strip Chart - ${projectName}` : "Station Strip Chart");
  }, [location.pathname, saveRouteTitle]);

  useEffect(() => {
    if (!projectId) return;
    setLoading(true); setIdx(0);
    getStationDetail(projectId)
      .then((d) => setStations((d && d.stations) || []))
      .catch(() => setStations([]))
      .finally(() => setLoading(false));
  }, [projectId]);

  const st = stations[idx];
  const html = useMemo(() => (st ? renderStationHTML(st) : ""), [st]);

  // every station activity that has an RFI -> clickable list (opens the signed PDF in a new tab)
  const rfis = useMemo(() => {
    const out = [];
    (st?.components || []).forEach((c) =>
      (c.subs || []).forEach((s) =>
        (s.activities || []).forEach((a) => {
          if (a.rfi) out.push({ rfi: a.rfi, comp: c.name, sub: s.name, act: a.name, status: a.status });
        })
      )
    );
    return out;
  }, [st]);

  return (
    <Dashboard>
      <style>{CSS}</style>
      <div className="stn2d" style={{ padding: 20, maxWidth: 1120, margin: "0 auto" }}>
        <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", flexWrap: "wrap", gap: 12, marginBottom: 6 }}>
          <div>
            <div style={{ fontSize: 21, fontWeight: 800 }}>Station 2D Map{st ? ` — ${st.name}` : ""}</div>
            <div style={{ fontSize: 12, color: "#64748b" }}>
              {loading ? "Loading…" : st ? `${st.section || ""} · CH ${((+st.fromM || 0) / 1000).toFixed(3)}–${((+st.toM || 0) / 1000).toFixed(3)} km · overall ${Math.round(st.overallPct || 0)}%` : "No stations for this project."}
            </div>
          </div>
          {stations.length > 0 && (
            <label style={{ fontSize: 11, fontWeight: 700, color: "#64748b" }}>
              STATION{" "}
              <select value={idx} onChange={(e) => setIdx(+e.target.value)} style={{ font: "inherit", fontSize: 13, border: "1px solid #cbd5e1", borderRadius: 8, padding: "6px 10px", background: "#fff" }}>
                {stations.map((s, i) => (<option key={i} value={i}>{s.name} — {Math.round(s.overallPct || 0)}%</option>))}
              </select>
            </label>
          )}
        </div>

        {loading ? (
          <div style={{ padding: 40, textAlign: "center", color: "#64748b" }}>Loading station data…</div>
        ) : !stations.length ? (
          <div style={{ padding: 40, textAlign: "center", color: "#64748b", border: "1px solid #dbe3ec", borderRadius: 12, background: "#fff", marginTop: 14 }}>
            No stations recorded for this project.
          </div>
        ) : (
          <>
            <div dangerouslySetInnerHTML={{ __html: html }} />
            <div className="card" style={{ background: "#fff", border: "1px solid #dbe3ec", borderRadius: 12, padding: 14, marginTop: 14 }}>
              <div className="ch" style={{ fontWeight: 700, fontSize: 14, color: "#1e3a5f", marginBottom: 10 }}>
                RFIs {rfis.length ? `(${rfis.length})` : ""}
              </div>
              {rfis.length === 0 ? (
                <div style={{ fontSize: 12.5, color: "#64748b" }}>No RFIs raised for this station yet.</div>
              ) : (
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
                  <thead>
                    <tr>{["RFI ID", "Component", "Activity", "Status", "Open"].map((h) => (
                      <th key={h} style={{ textAlign: "left", padding: "6px 8px", borderBottom: "1px solid #e2e8f0", color: "#64748b" }}>{h}</th>
                    ))}</tr>
                  </thead>
                  <tbody>
                    {rfis.map((r, i) => (
                      <tr key={i} style={{ borderBottom: "1px solid #eef2f6" }}>
                        <td style={{ padding: "6px 8px", fontFamily: "monospace", whiteSpace: "nowrap" }}>{r.rfi}</td>
                        <td style={{ padding: "6px 8px" }}>{r.comp || "-"}</td>
                        <td style={{ padding: "6px 8px" }}>{r.act || "-"}</td>
                        <td style={{ padding: "6px 8px" }}>{r.status || "-"}</td>
                        <td style={{ padding: "6px 8px", whiteSpace: "nowrap" }}>
                          <span onClick={() => openRfiDoc(r.rfi)} title="Open RFI PDF in a new tab"
                            style={{ color: "#2563eb", fontWeight: 700, textDecoration: "underline", cursor: "pointer" }}>Open</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </>
        )}
      </div>
    </Dashboard>
  );
}
