import React, { useMemo, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useFormation } from "./hooks/useFormation";
import { buildRows } from "./utils/formationRender";
import { setBridgeSelection } from "./services/bridgeConfigStore";
import "./styles/formation.css";

// React port of run/formation.html. Renders the same 3km-row SVG strip;
// clicking a bridge stashes its config (sessionStorage, same mechanism
// the original used) and routes to the 3D viewer instead of doing a
// location.href to bridge-generator-fbx.html.
export default function FormationDashboard() {
  const { data, error, loading, reload } = useFormation();
  const navigate = useNavigate();
  const rowsRef = useRef(null);

  // buildRows() is a straight port of main()'s row-building loop; it also
  // returns `placed`, the idx -> {sel,cfg,...} lookup the click handler needs.
  const built = useMemo(() => (data ? buildRows(data) : null), [data]);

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
          <h1 id="title">{title}</h1>
          <div className="sub" id="sub">
            {src}
            {data.project ? ` · Project ${data.project}` : ""} · live from PMIS
            {!anyProg && (
              <>
                {" "}
                · <b style={{ color: "#b5651d" }}>no progress recorded yet — all shown as Not started</b>
              </>
            )}
            {" "}— each row spans 3&nbsp;km. Click a bridge to open its 3D model.
          </div>
        </div>
        <button className="reload-btn" onClick={reload} title="Re-query the database">
          ⟳ Reload
        </button>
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

      {/* SVG pattern def: diagonal hatch used to mark CUTTING segments */}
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
