import React, { useEffect, useMemo, useRef, useState } from "react";
import { getTrackwork, getTrackSegment, openRfiDoc } from "../Formation/services/formationService";

/* Track Work Execution Strip Chart — the TRACK counterpart to the civil FormationDashboard.
   Data: GET /api/trackwork  (vw_execution_stripchart_overview WHERE structure_type='Track Work').
   Works like earthwork: DONE = has an rfi_id. 12 component-level activities per chainage;
   chainages come straight from the view, so they auto-adjust as RFIs are raised. */

const ACTS_FALLBACK = [
  "Destressing", "Final Ballast Laying", "Machine Packing 3rd Round", "Machine Packing 2nd Round",
  "Machine Packing 1st Round", "Flash Butt Welding", "Painting", "Rail Rack Unloading", "Manual Packing",
  "Temporary Linking", "Sleeper Laying", "Ballast Spreading",
];
const SC = { completed: "#1EA64A", in_progress: "#E6A817", not_started: "#C7CED6" };
const SL = { completed: "Completed", in_progress: "In Progress", not_started: "Not Started" };

const VBW = 1200, PX0 = 210, PX1 = 1186, ROWY = 12, ROWH = 18;
const esc = (s) => String(s).replace(/[&<>]/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[m]));
const xOf = (ch, k0, k1) => PX0 + ((ch - k0) / (k1 - k0)) * (PX1 - PX0);

function bandSVG(data, k0, k1) {
  const acts = data.activities;
  let g = "";
  g += `<rect x="${PX0}" y="${ROWY - 2}" width="${PX1 - PX0}" height="${ROWH * acts.length + 4}" fill="#f7fafc"/>`;
  for (let c = Math.ceil(k0 * 2) / 2; c <= k1 + 1e-6; c += 0.5) {
    const x = xOf(c, k0, k1);
    g += `<line x1="${x.toFixed(1)}" y1="${ROWY - 2}" x2="${x.toFixed(1)}" y2="${ROWY + ROWH * acts.length + 2}" stroke="#e7edf2" stroke-width="0.6"/>`;
  }
  acts.forEach((act, i) => {
    const y = ROWY + i * ROWH;
    g += `<text x="${PX0 - 7}" y="${y + ROWH / 2 + 3}" text-anchor="end" font-size="9.5" fill="#475569">${esc(act)}</text>`;
    g += `<rect x="${PX0}" y="${y + 1}" width="${PX1 - PX0}" height="${ROWH - 2}" fill="${SC.not_started}"/>`;
    (data.segments[act] || []).forEach((sg) => {
      const a = sg.fromM / 1000, b = sg.toM / 1000;
      if (b <= k0 || a >= k1) return;
      const x = xOf(Math.max(a, k0), k0, k1), w = xOf(Math.min(b, k1), k0, k1) - x;
      if (w < 0.3) return;
      g += `<rect x="${x.toFixed(1)}" y="${y + 1}" width="${w.toFixed(1)}" height="${ROWH - 2}" fill="${SC[sg.status] || SC.not_started}"/>`;
    });
    g += `<line x1="${PX0}" y1="${y + ROWH}" x2="${PX1}" y2="${y + ROWH}" stroke="#eaeff3" stroke-width="0.5"/>`;
  });
  const ay = ROWY + ROWH * acts.length;
  for (let c = Math.ceil(k0 * 2) / 2; c <= k1 + 1e-6; c += 0.5) {
    const x = xOf(c, k0, k1);
    g += `<line x1="${x.toFixed(1)}" y1="${ay}" x2="${x.toFixed(1)}" y2="${ay + 4}" stroke="#b7c2cc" stroke-width="0.8"/>`;
    g += `<text x="${x.toFixed(1)}" y="${ay + 14}" text-anchor="middle" font-size="8.5" fill="#94a3b8">${c.toFixed(1)}</text>`;
  }
  const VBH = ay + 20;
  return `<svg class="trk-band" data-k0="${k0}" data-k1="${k1}" viewBox="0 0 ${VBW} ${VBH}" style="display:block;width:100%;height:auto">${g}</svg>`;
}

export default function TrackDashboard({ projectId }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [bandKm, setBandKm] = useState(5);
  const [pop, setPop] = useState(null); // { a, b, rows, x, y, loading }
  const rowsRef = useRef(null);

  useEffect(() => {
    let on = true;
    setData(null); setError(null);
    getTrackwork(projectId)
      .then((d) => { if (on) setData(d); })
      .catch((e) => { if (on) setError(e?.message || "Could not load Track Work"); });
    return () => { on = false; };
  }, [projectId]);

  const bands = useMemo(() => {
    if (!data || data.fromM == null || data.toM == null) return [];
    const kmMin = Math.floor((data.fromM / 1000) / bandKm) * bandKm;
    const kmMax = data.toM / 1000;
    const out = [];
    for (let k0 = kmMin; k0 < kmMax - 1e-6; k0 += bandKm) {
      const k1 = Math.min(kmMax, k0 + bandKm);
      out.push({ k0, k1, svg: bandSVG(data, k0, k1) });
    }
    return out;
  }, [data, bandKm]);

  async function handleClick(ev) {
    const svg = ev.target.closest("svg.trk-band");
    if (!svg) return;
    const k0 = +svg.dataset.k0, k1 = +svg.dataset.k1;
    const r = svg.getBoundingClientRect();
    const px = ((ev.clientX - r.left) / r.width) * VBW;
    if (px < PX0 || px > PX1) { setPop(null); return; }
    const ch = k0 + ((px - PX0) / (PX1 - PX0)) * (k1 - k0);
    const a = Math.max(0, ch - 0.03), b = ch + 0.03;
    const x = Math.min(ev.clientX + 12, window.innerWidth - 500), y = Math.min(ev.clientY + 12, window.innerHeight - 320);
    setPop({ a, b, rows: null, loading: true, x, y });
    try {
      const rows = await getTrackSegment(Math.round(a * 1000), Math.round(b * 1000), projectId);
      setPop((p) => (p ? { ...p, rows: Array.isArray(rows) ? rows : [], loading: false } : p));
    } catch (e) {
      setPop((p) => (p ? { ...p, rows: [], loading: false } : p));
    }
  }

  const stCol = (st) => (st === "completed" ? "#1EA64A" : st === "in_progress" ? "#E6A817" : "#64748b");

  if (error) return <div style={{ padding: 40, textAlign: "center", color: "#dc2626" }}>{error}</div>;
  if (!data) return <div style={{ padding: 40, textAlign: "center", color: "#64748b" }}>Loading Track Work from SQL…</div>;

  const hasData = data.fromM != null && bands.length > 0;
  const totLen = data.fromM != null ? (data.toM / 1000 - data.fromM / 1000).toFixed(2) : "0";

  return (
    <div className="trk" style={{ fontFamily: "Roboto,'Segoe UI',sans-serif" }}>
      <style>{`
        .trk .trk-head{ display:flex; align-items:flex-end; justify-content:space-between; gap:16px; flex-wrap:wrap; margin-bottom:6px; }
        .trk h2{ font-size:18px; font-weight:800; margin:0; color:#0f172a; }
        .trk .sub{ font-size:12px; color:#64748b; margin-top:2px; }
        .trk .vb{ display:inline-flex; border:1px solid #cbd5e1; border-radius:8px; overflow:hidden; }
        .trk .vb button{ background:#fff; color:#475569; border:0; font:inherit; font-size:12px; font-weight:600; padding:6px 11px; cursor:pointer; }
        .trk .vb button.on{ background:#2f4a5a; color:#fff; }
        .trk .legend{ display:flex; gap:15px; margin:10px 0 8px; font-size:11px; color:#475569; font-weight:600; flex-wrap:wrap; align-items:center; }
        .trk .legend i{ display:inline-block; width:15px; height:10px; border-radius:2px; margin-right:5px; vertical-align:middle; }
        .trk .band{ background:#fff; border:1px solid #dbe3ec; border-radius:12px; margin-top:10px; overflow:hidden; box-shadow:0 1px 2px rgba(15,23,42,.04); }
        .trk .bh{ display:flex; align-items:baseline; justify-content:space-between; padding:8px 14px 2px; }
        .trk .bh .km{ font-size:15px; font-weight:800; color:#2f4a5a; }
        .trk .bh .len{ font-size:11px; color:#94a3b8; }
      `}</style>

      <div className="trk-head">
        <div>
          <h2>Track Work — Execution Strip Chart</h2>
          <div className="sub">
            Linear chainage-wise activity monitoring · {data.activities.length} activities
            {!hasData && " · no Track Work RFIs for this project yet"}
          </div>
        </div>
        <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
          <label style={{ fontSize: 11, fontWeight: 700, color: "#64748b" }}>VIEW BY{" "}
            <span className="vb">
              {[1, 5, 10].map((km) => (
                <button key={km} className={bandKm === km ? "on" : ""} onClick={() => setBandKm(km)}>{km} km</button>
              ))}
            </span>
          </label>
        </div>
      </div>

      <div className="legend">
        <span style={{ color: "#64748b", fontWeight: 700 }}>Activity Status :</span>
        <span><i style={{ background: SC.completed }} />Completed</span>
        <span><i style={{ background: SC.in_progress }} />In Progress</span>
        <span><i style={{ background: SC.not_started }} />Not Started</span>
        <span style={{ marginLeft: "auto", color: "#64748b" }}>Total Length: {totLen} km</span>
      </div>

      {!hasData ? (
        <div style={{ padding: 30, textAlign: "center", color: "#64748b", background: "#fff", border: "1px solid #dbe3ec", borderRadius: 12 }}>
          No Track Work chainages in the view for this project yet.
        </div>
      ) : (
        <div ref={rowsRef} onClick={handleClick}>
          {bands.map((bd, i) => (
            <div className="band" key={i}>
              <div className="bh">
                <span className="km">KM {bd.k0.toFixed(2)} – {bd.k1.toFixed(2)}</span>
                <span className="len">Length: {(bd.k1 - bd.k0).toFixed(2)} km</span>
              </div>
              <div dangerouslySetInnerHTML={{ __html: bd.svg }} />
            </div>
          ))}
        </div>
      )}

      {pop && (
        <div style={{ position: "fixed", left: pop.x, top: pop.y, zIndex: 60, minWidth: 440, maxWidth: 580,
          background: "#0c1f31", color: "#dce9f4", border: "1px solid #27465f", borderRadius: 11,
          boxShadow: "0 14px 38px rgba(0,0,0,.45)", fontSize: 12, overflow: "hidden" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, padding: "9px 13px", background: "#0a1a28", borderBottom: "1px solid #22415a" }}>
            <span style={{ fontWeight: 800, color: "#fff" }}>CH {pop.a.toFixed(3)} – {pop.b.toFixed(3)}  |  Track Work Details</span>
            <span style={{ cursor: "pointer", color: "#8aa4ba", fontWeight: 700 }} onClick={() => setPop(null)}>✕</span>
          </div>
          <div style={{ maxHeight: 300, overflow: "auto" }}>
            {pop.loading ? (
              <div style={{ color: "#8aa4ba", padding: 14, textAlign: "center" }}>Loading…</div>
            ) : !pop.rows || !pop.rows.length ? (
              <div style={{ color: "#8aa4ba", padding: 14, textAlign: "center" }}>No track activities at this chainage.</div>
            ) : (
              <table style={{ borderCollapse: "collapse", width: "100%" }}>
                <thead>
                  <tr>{["Chainage (km)", "Activity", "Status", "Unit", "Qty", "RFI No.", "Inspection Date", "Open"].map((h) => (
                    <th key={h} style={{ textAlign: "left", fontSize: 9.5, letterSpacing: ".04em", textTransform: "uppercase", color: "#7fc4ff", fontWeight: 800, padding: "7px 10px 6px", position: "sticky", top: 0, background: "#0a1a28" }}>{h}</th>
                  ))}</tr>
                </thead>
                <tbody>
                  {pop.rows.map((r, i) => (
                    <tr key={i}>
                      <td style={td}>{(r.fromM / 1000).toFixed(3)} – {(r.toM / 1000).toFixed(3)}</td>
                      <td style={td}>{r.activity}</td>
                      <td style={td}><span style={{ display: "inline-block", padding: "1px 7px", borderRadius: 6, fontWeight: 800, fontSize: 10, background: stCol(r.status), color: "#fff" }}>{SL[r.status] || r.status}</span></td>
                      <td style={td}>{r.unit || ""}</td>
                      <td style={td}>{r.qty == null ? "-" : r.qty}</td>
                      <td style={{ ...td, color: "#7fc4ff", fontWeight: 700 }}>{r.rfi || "-"}</td>
                      <td style={td}>{r.inspected || "-"}</td>
                      <td style={td}>
                        {r.rfi ? (
                          <span onClick={() => openRfiDoc(r.rfi)} title="Open RFI PDF in a new tab"
                            style={{ color: "#7fc4ff", fontWeight: 700, textDecoration: "underline", cursor: "pointer" }}>Open</span>
                        ) : "-"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

const td = { padding: "6px 10px", borderTop: "1px solid #16324a", fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" };
