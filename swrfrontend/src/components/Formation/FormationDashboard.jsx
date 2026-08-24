import React, { useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useFormation } from "./hooks/useFormation";
import { buildRows } from "./utils/formationRender";
import { setBridgeSelection } from "./services/bridgeConfigStore";
import "./styles/formation.css";

const ZOOM_OPTIONS = [
  { value: 3000, label: "3 km / row" },
  { value: 1500, label: "1.5 km / row" },
  { value: 1000, label: "1 km / row" },
  { value: 500, label: "500 m / row" },
];

export default function FormationDashboard({ projectId } = {}) {
  const { data, error, loading, reload } = useFormation(projectId);
  const navigate = useNavigate();
  const rowsRef = useRef(null);
  const [section, setSection] = useState("__all__");
  const [mPerRow, setMPerRow] = useState(3000);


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
    ? "South Western Railway · Formation Alignment"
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
      progress: p.rows && p.rows.length ? p.elements : null,
      progressRows: p.rows && p.rows.length ? p.rows : null,
      returnTo: "/swrpmis/formation",
    });
    navigate("/bridge-viewer");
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

      <div className="rows" ref={rowsRef} onClick={handleRowsClick}>
        {built.rows.map((svg, i) => (
          <div className="row" key={i} dangerouslySetInnerHTML={{ __html: svg }} />
        ))}
      </div>
    </div>
  );
}
