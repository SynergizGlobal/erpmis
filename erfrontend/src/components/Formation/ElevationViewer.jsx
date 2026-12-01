import React, { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { buildConfig } from "./lib/bridge3d/adapter";
import { typeFor } from "./lib/bridge3d/types";
import { elevationSVG } from "./lib/bridge3d/elevation";
import { setBridgeSelection } from "./services/bridgeConfigStore";
import "./styles/elevation.css";

// Representative bridge types - same hardcoded CASES as elevation.html.
const CASES = [
  { title: "PSC Slab \u00b7 RUB 70/2", sel: { type: "PSC Slab", code: "70/2", spans: 1, lines: 1, pilesPerAbutment: 8, lifts: 5, girders: 5, statusMode: "in-progress", delayedLast: true } },
  { title: "PSC Girder viaduct", sel: { type: "PSC Girder", code: "92", spans: 5, lines: 1, foundation: "Pile Foundation", lifts: 2, girders: 4, statusMode: "in-progress" } },
  { title: "Composite Girder ROB", sel: { type: "Composite Girder", code: "ROB-1", spans: 3, lines: 1, foundation: "Open Foundation", pilesPerAbutment: 0, lifts: 2, girders: 3, statusMode: "in-progress" } },
  { title: "RCC Box \u00b7 Br. No.31", sel: { type: "RCC Box", code: "31", statusMode: "in-progress" } },
  { title: "OWG steel truss", sel: { type: "OWG", code: "88", spans: 2, lines: 1, foundation: "Well Foundation", pilesPerAbutment: 0, lifts: 2, girders: 2, statusMode: "in-progress" } },
  { title: "RCC Slab", sel: { type: "RCC Slab", code: "124", spans: 1, lines: 1, lifts: 4, girders: 4, statusMode: "completed" } },
];

export default function ElevationViewer() {
  const navigate = useNavigate();

  const cards = useMemo(
    () =>
      CASES.map((c) => {
        try {
          const cfg = buildConfig(c.sel);
          const t = typeFor(cfg.meta.type);
          const el = elevationSVG(cfg, t, { height: 150, stroke: 0.8 });
          return { ...c, svg: el.svg, cfg, error: null };
        } catch (e) {
          return { ...c, svg: null, cfg: null, error: e.message };
        }
      }),
    []
  );

  function openIn3D(card) {
    if (!card.cfg) return;
    setBridgeSelection({ sel: card.sel, cfg: card.cfg, returnTo: "/elevation" });
    navigate("/bridge-viewer");
  }

  return (
    <div className="elevation-page">
      <h1>Bridge · 3D → 2D Elevation</h1>
      <div className="sub">
        Each drawing is projected directly from the parametric 3D model — exact levels, coloured by status.
        Click a card to open its full 3D.
      </div>
      <div className="legend">
        <span><i style={{ background: "#16a34a" }} />Built / actual</span>
        <span><i style={{ background: "#2563eb" }} />Planned</span>
        <span><i style={{ background: "#f97316" }} />Delay</span>
        <span><i style={{ background: "#e2e8f0", border: "1px solid #cbd5e1" }} />Pending</span>
      </div>
      <div className="grid">
        {cards.map((c, i) => (
          <div className="card" key={i} onClick={() => openIn3D(c)}>
            <h2>{c.title}</h2>
            <div className="meta">{c.sel.type} · 3D → 2D</div>
            <div className="draw">
              {c.svg ? (
                <div dangerouslySetInnerHTML={{ __html: c.svg }} />
              ) : (
                <span style={{ color: "#ef4444", fontSize: 12 }}>error: {c.error}</span>
              )}
            </div>
            <div className="open">Open in 3D →</div>
          </div>
        ))}
      </div>
    </div>
  );
}
