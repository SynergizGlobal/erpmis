import React, { useMemo, useRef, useState, useEffect } from "react";
import { createPortal } from "react-dom";
import BridgeViewer from "./BridgeViewer";
import { useFormation } from "./hooks/useFormation";
import { buildRows } from "./utils/formationRender";
import { setBridgeSelection } from "./services/bridgeConfigStore";
import { getSegmentDetail, getEarthworkPayments, openRfiDoc } from "./services/formationService";
import "./styles/formation.css";

const stCol = (p) => (p >= 0.999 ? "#1b8a3b" : p >= 0.9 ? "#4e8f2f" : p > 0 ? "#e08a1e" : "#5f6368");

const _payThL = { textAlign: "left", padding: "8px 12px", fontWeight: 700, fontSize: 11.5, whiteSpace: "nowrap" };
const _payThC = { textAlign: "center", padding: "8px 10px", fontWeight: 700, fontSize: 11.5, whiteSpace: "nowrap" };
const _payTdL = { textAlign: "left", padding: "8px 12px", borderTop: "1px solid #e5eaf0", color: "#1f2937", whiteSpace: "nowrap" };
const _payTdC = { textAlign: "center", padding: "8px 10px", borderTop: "1px solid #e5eaf0", color: "#1f2937", fontVariantNumeric: "tabular-nums" };

const ZOOM_OPTIONS = [
  { value: 3000, label: "3 km / row" },
  { value: 1500, label: "1.5 km / row" },
  { value: 1000, label: "1 km / row" },
  { value: 500, label: "500 m / row" },
];

export default function FormationDashboard({ projectId } = {}) {
  const { data, error, loading, reload } = useFormation(projectId);
  const rowsRef = useRef(null);
  const [section, setSection] = useState("__all__");
  const [mPerRow, setMPerRow] = useState(3000);
  const [pop, setPop] = useState(null); // right-click inspect popup: {x,y,from,to,kind,rows,loading}
  const [show3d, setShow3d] = useState(false); // 3D opens as a full-screen overlay (covers the sidebar; instant Back)

  // While a bridge's 3D is open, the address bar shows that bridge's own shareable link
  // (/erpmis/bridge-viewer?project=..&structure=..) - the same link the Progress Table uses -
  // so the link is identical whichever way the bridge was opened. The browser's back button
  // closes the 3D and returns the address bar to the strip chart.
  useEffect(() => {
    if (!show3d) return;
    const onPop = () => { if (!/\/bridge-viewer$/.test(window.location.pathname)) setShow3d(false); };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [show3d]);
  const closeBridge = () => {
    if (/\/bridge-viewer$/.test(window.location.pathname)) window.history.back();   // popstate above closes it
    else setShow3d(false);
  };
  const [pay, setPay] = useState(null); // earthwork payments summary table

  useEffect(() => {
    if (!pop) return;
    const close = (e) => { if (!(e.target.closest && e.target.closest("#ewpop"))) setPop(null); };
    const onScroll = (e) => { if (!(e.target.closest && e.target.closest("#ewpop"))) setPop(null); };   // close on PAGE scroll, not scroll inside the popup
    document.addEventListener("pointerdown", close);
    window.addEventListener("scroll", onScroll, true);
    return () => { document.removeEventListener("pointerdown", close); window.removeEventListener("scroll", onScroll, true); };
  }, [pop]);

  useEffect(() => {
    let ok = true;
    getEarthworkPayments(projectId).then((d) => ok && setPay(d)).catch(() => ok && setPay(null));
    return () => { ok = false; };
  }, [projectId]);

  async function handleRowsContextMenu(ev) {
    const t = ev.target.closest("[data-ew]");
    if (!t) return; // let the normal browser menu appear elsewhere
    ev.preventDefault();
    const from = +t.getAttribute("data-from"), to = +t.getAttribute("data-to"), kind = t.getAttribute("data-kind");
    const x = Math.min(ev.clientX + 4, window.innerWidth - 470);
    const y = Math.min(ev.clientY + 4, window.innerHeight - 300);
    setPop({ x, y, from, to, kind, rows: null, loading: true });
    try {
      const rows = await getSegmentDetail(from, to, kind, projectId);
      setPop((p) => (p && p.from === from && p.to === to && p.kind === kind ? { ...p, rows, loading: false } : p));
    } catch (e) {
      setPop((p) => (p ? { ...p, rows: [], loading: false, err: e.message } : p));
    }
  }


  const built = useMemo(
    () => (data ? buildRows(data, { section, mPerRow }) : null),
    [data, section, mPerRow]
  );

  if (error) {
    return (
      <div className="formation-page">
        <div id="loading">
          <span className="err">{error}</span>
        </div>
      </div>
    );
  }
  if (loading || !built) {
    return (
      <div className="formation-page">
        <div id="loading">Loading P02 alignment from SQL…</div>
      </div>
    );
  }
  if (built.error) {
    return (
      <div className="formation-page">
        <div id="loading">{built.error}</div>
      </div>
    );
  }

  const src = data.source || "PMIS";
  const title = /^SWR/.test(src)
    ? "Eastern Railway · Formation Alignment"
    : /^WCR/.test(src)
    ? "West Central Railway · Formation Alignment"
    : "PMIS · Formation Alignment";
  const anyProg = (data.bridges || []).some((b) => (b.structPct || 0) > 0);
  const sections = data.sections || [];
  const incompleteCount = data.incompleteCount || 0;

  function handleRowsClick(ev) {
    const g = ev.target.closest(".bridge");
    if (!g) return;
    const idx = +g.getAttribute("data-idx");
    const p = built.placed[idx];
    if (!p) return;
    setBridgeSelection({
      sel: { ...p.sel, project: data.project },
      cfg: p.cfg,
      progress: p.elements && Object.keys(p.elements).length ? p.elements : null,
      progressRows: p.rows && p.rows.length ? p.rows : null,
      returnTo: "/erpmis/formation",
      info: p.info || {},
    });
    setShow3d(true);   // open the 3D as a full-screen overlay instead of navigating away (instant Back, hides sidebar)
    // show this bridge's unique link in the address bar (no reload - the overlay stays instant)
    const proj = data.project || projectId;
    if (proj && p.structure) {
      window.history.pushState({ bridge3d: true }, "",
        `/erpmis/bridge-viewer?project=${encodeURIComponent(proj)}&structure=${encodeURIComponent(p.structure)}`);
    }
  }

  return (
    <div className="formation-page">
      <header>
        <div>
          <div className="sub" id="sub">
            {src}
            {data.project ? ` · Project ${data.project}` : ""} · <b>view-only</b>{" "}
            (vw_execution_stripchart_overview) — <b>{(data.bridges || []).length}</b> structures built
            {incompleteCount > 0 && (
              <>
                {" · "}
                <b style={{ color: "#b5651d" }}>
                  {incompleteCount} data incomplete (hidden until the view has their parts)
                </b>
              </>
            )}
            {!anyProg && (
              <>
                {" "}
                · <b style={{ color: "#b5651d" }}>no progress yet</b>
              </>
            )}
            {" "}— each row spans {(mPerRow / 1000).toFixed(mPerRow < 1000 ? 2 : 1)}&nbsp;km. Click a bridge to
            open its 3D model.
          </div>
        </div>
        <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
          <label style={{ fontSize: 11, fontWeight: 700, color: "#64748b", letterSpacing: ".04em" }}>
            SECTION{" "}
            <select
              value={section}
              onChange={(ev) => setSection(ev.target.value)}
              style={{
                font: "inherit",
                fontSize: 12,
                fontWeight: 600,
                marginLeft: 4,
                padding: "6px 9px",
                border: "1px solid #cbd5e1",
                borderRadius: 8,
                background: "#fff",
                color: "#0f172a",
              }}
            >
              <option value="__all__">All sections</option>
              {sections.map((sc) => (
                <option key={sc} value={sc}>
                  {sc}
                </option>
              ))}
            </select>
          </label>
          <label style={{ fontSize: 11, fontWeight: 700, color: "#64748b", letterSpacing: ".04em" }}>
            ZOOM{" "}
            <select
              value={mPerRow}
              onChange={(ev) => setMPerRow(+ev.target.value)}
              style={{
                font: "inherit",
                fontSize: 12,
                fontWeight: 600,
                marginLeft: 4,
                padding: "6px 9px",
                border: "1px solid #cbd5e1",
                borderRadius: 8,
                background: "#fff",
                color: "#0f172a",
              }}
            >
              {ZOOM_OPTIONS.map((z) => (
                <option key={z.value} value={z.value}>
                  {z.label}
                </option>
              ))}
            </select>
          </label>
          <button className="reload-btn" onClick={reload} title="Re-query the database">
            ⟳ Reload
          </button>
        </div>
      </header>

      <div className="legend">
        <span><i style={{ background: "#1b5e20" }} />Completed (100%)</span>
        <span><i style={{ background: "#558b2f" }} />Almost completed (90–99%)</span>
        <span><i style={{ background: "#b5651d" }} />In progress</span>
        <span><i style={{ background: "#ffffff", border: "1px solid #aab2bf" }} />Not started</span>
        <span><i style={{ borderBottom: "2px solid #15803d", height: 0, background: "none" }} />FL</span>
        <span><i style={{ background: "#d9b981" }} />▲ Fill (embankment)</span>
        <span>
          <i
            style={{
              background: "#cdab7e",
              backgroundImage:
                "repeating-linear-gradient(45deg,#8a6a45 0 1.5px,transparent 1.5px 5px)",
            }}
          />
          ▼ Cut (cutting)
        </span>
        <span><i style={{ background: "#8d99ae" }} />Blanketing</span>
      </div>

      <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true">
        <defs>
          <pattern id="cutHatch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="5" height="5" fill="#cdab7e" />
            <line x1="0" y1="0" x2="0" y2="5" stroke="#8a6a45" strokeWidth="1.5" />
          </pattern>
        </defs>
      </svg>

      {pay && pay.rows && pay.rows.length > 0 && (() => {
        const ord = (m) => parseFloat(String(m).replace("%", "")) || 0;
        const milestones = [...new Set(pay.rows.map((r) => r.milestone))].sort((a, b) => ord(a) - ord(b));
        const byType = {};
        pay.rows.forEach((r) => {
          (byType[r.workType] || (byType[r.workType] = { unit: r.unit, cells: {} })).cells[r.milestone] = r.completed;
        });
        return (
          <div style={{ margin: "0 0 16px", border: "1px solid #dbe2ea", borderRadius: 10, overflow: "hidden", overflowX: "auto" }}>
            <table style={{ borderCollapse: "collapse", width: "100%", fontSize: 12.5, minWidth: 720 }}>
              <thead>
                <tr style={{ background: "#13294b", color: "#fff" }}>
                  <th rowSpan={2} style={_payThL}>Work Type</th>
                  <th rowSpan={2} style={_payThL}>Unit</th>
                  <th colSpan={milestones.length} style={{ ..._payThC, borderLeft: "1px solid #2b457a" }}>Progress (Cumulative %)</th>
                </tr>
                <tr style={{ background: "#1d3a6b", color: "#fff" }}>
                  {milestones.map((m) => (<th key={m} style={_payThC}>{m}</th>))}
                </tr>
              </thead>
              <tbody>
                {Object.keys(byType).map((t) => (
                  <tr key={t}>
                    <td style={{ ..._payTdL, fontWeight: 700 }}>
                      <span style={{ display: "inline-block", width: 10, height: 10, borderRadius: 2, background: t === "Earthwork" ? "#4e8f2f" : "#8d99ae", marginRight: 7, verticalAlign: "middle" }} />
                      {t}
                    </td>
                    <td style={_payTdL}>{byType[t].unit || "Km"}</td>
                    {milestones.map((m) => (<td key={m} style={_payTdC}>{byType[t].cells[m] != null ? byType[t].cells[m] : "\u2014"}</td>))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      })()}

      <div className="rows" ref={rowsRef} onClick={handleRowsClick} onContextMenu={handleRowsContextMenu}>
        {built.rows.map((svg, i) => (
          <div className="row" key={i} dangerouslySetInnerHTML={{ __html: svg }} />
        ))}
      </div>

      {pop && (
        <div id="ewpop" style={{ position: "fixed", left: pop.x, top: pop.y, zIndex: 10000 }}>
          <div className="ewpop-h">
            <span>
              CH {(pop.from / 1000).toFixed(3)} – {(pop.to / 1000).toFixed(3)} · {pop.kind}
            </span>
            <span className="x" onClick={() => setPop(null)}>✕</span>
          </div>
          <div className="ewpop-b">
            {pop.loading ? (
              <div className="empty">Loading…</div>
            ) : pop.err ? (
              <div className="empty err">Error: {pop.err}</div>
            ) : !pop.rows || !pop.rows.length ? (
              <div className="empty">No detail rows for this segment.</div>
            ) : (
              <table>
                <thead>
                  <tr><th>Layer / activity</th><th>Unit</th><th>Qty</th><th>%</th><th>RFI</th><th>Inspected</th><th>Open</th></tr>
                </thead>
                <tbody>
                  {pop.rows.map((r, i) => (
                    <tr key={i}>
                      <td>{r.layer || "—"}</td>
                      <td>{r.unit || "—"}</td>
                      <td>{r.qty ?? ""}</td>
                      <td><span className="pill" style={{ background: stCol(r.pct || 0), color: "#fff" }}>{Math.round((r.pct || 0) * 100)}</span></td>
                      <td className="rfi">{r.rfi || "—"}</td>
                      <td>{r.inspected || "—"}</td>
                      <td>{r.rfi ? (<span onClick={() => openRfiDoc(r.rfi)} title="Open RFI PDF in a new tab" style={{ color: "#1d4ed8", fontWeight: 700, textDecoration: "underline", cursor: "pointer" }}>Open</span>) : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* 3D model as a full-screen overlay on TOP of everything (covers the blue sidebar); the strip
          chart stays mounted underneath so "← Back" (onBack) closes instantly — no reload. */}
      {show3d && createPortal(
        <div style={{ position: "fixed", inset: 0, zIndex: 2147483647, background: "#0b1320" }}>
          <BridgeViewer onBack={closeBridge} />
        </div>,
        document.body   // portal to <body> so it escapes the sidebar's backdrop-filter / Layout stacking context
      )}
    </div>
  );
}