import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getBridgeList, getBridgeDetail } from "./services/formationService";
import { buildConfig } from "./lib/bridge3d/adapter";
import { groupToElevationSVG } from "./lib/bridge3d/elevation";
import { buildRealisticBridge, makeMaterials } from "./lib/bridge-real";
import { setBridgeSelection } from "./services/bridgeConfigStore";
import "./styles/bridges.css";

const arr = (x) => (Array.isArray(x) ? x : x == null ? [] : [x]);
const pct = (v) => (v == null ? "" : v <= 1 ? Math.round(v * 100) : Math.round(v));

export default function BridgeList() {
  const navigate = useNavigate();
  const [all, setAll] = useState([]);
  const [loadError, setLoadError] = useState(null);
  const [query, setQuery] = useState("");
  const [openName, setOpenName] = useState(null); // name of bridge in the open drawer
  const [detail, setDetail] = useState(null);
  const [detailError, setDetailError] = useState(null);

  const loadList = () => {
    setLoadError(null);
    setAll([]);
    getBridgeList()
      .then((data) => setAll(arr(data)))
      .catch((e) =>
        setLoadError(
          `Could not reach the database API (${e.message}). Make sure the SWR server (serve_swr.py) is running and the SWR PostgreSQL is reachable.`
        )
      );
  };
  useEffect(loadList, []);

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return all.filter((b) => !q || `${b.name} ${b.type} ${b.cls}`.toLowerCase().includes(q));
  }, [all, query]);

  useEffect(() => {
    if (!openName) return;
    setDetail(null);
    setDetailError(null);
    getBridgeDetail(openName)
      .then((d) => setDetail(d))
      .catch((e) => setDetailError(e.message));
  }, [openName]);

  // derive a generator config from the real progress + render the elevation, same as openDetail() did
  const derived = useMemo(() => {
    if (!detail) return null;
    const comps = arr(detail.components);
    const overall = (() => {
      let sum = 0,
        n = 0;
      comps.forEach((c) => {
        const s = arr(c.series);
        if (s.length) {
          const v = s[s.length - 1].pct;
          sum += v <= 1 ? v : v / 100;
          n++;
        }
      });
      return n ? sum / n : 0;
    })();
    const statusMode = overall >= 0.95 ? "completed" : overall <= 0.02 ? "not-started" : "in-progress";
    const sel = { type: detail.type, code: detail.structure, name: detail.structure, statusMode };
    let cfg = null,
      elevSvg = null,
      elevError = null;
    try {
      cfg = buildConfig(sel);
      const { group } = buildRealisticBridge(cfg, makeMaterials());
      const el = groupToElevationSVG(group, { height: 150, stroke: 0.6 });
      elevSvg = el.svg;
    } catch (e) {
      elevError = e.message;
    }
    const dateSet = new Set();
    comps.forEach((c) => arr(c.series).forEach((s) => dateSet.add(s.date)));
    const dates = [...dateSet].sort();
    return { comps, sel, cfg, elevSvg, elevError, dates };
  }, [detail]);

  function open3D() {
    if (!detail || !derived) return;
    const config = derived.cfg || buildConfig(derived.sel);
    config.dbProgress = { minDate: detail.minDate, maxDate: detail.maxDate, components: arr(detail.components) };
    setBridgeSelection({
      sel: { ...derived.sel, project: detail.project, contract: detail.contract },
      cfg: config,
      progress: null, // this list has no per-element % -> demo/time series, not stale formation data
      progressRows: null,
      returnTo: "/swrpmis/bridges",
    });
    navigate("/bridge-viewer");
  }

  return (
    <div className="bridges-page">
      <header>
        <div>
          <h1>South Western Railway · Bridges</h1>
          <div className="sub">Live from SWR PMIS · element progress</div>
        </div>
        <div className="spacer" />
        <input
          className="search"
          placeholder="Filter by name / type / class\u2026"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <span className="count">{all.length ? `${list.length} / ${all.length} bridges` : "\u2014"}</span>
        <button className="btn ghost" onClick={loadList} title="Re-query the database">
          ⟳ Reload
        </button>
      </header>

      <main>
        <table className="list">
          <thead>
            <tr>
              <th>#</th><th>Bridge</th><th>Type</th><th>Class</th><th>Components</th>
              <th style={{ width: 200 }}>Progress</th>
            </tr>
          </thead>
          <tbody>
            {loadError ? (
              <tr><td colSpan={6} className="msg">{loadError}</td></tr>
            ) : !all.length ? (
              <tr><td colSpan={6} className="msg">Loading bridges…</td></tr>
            ) : !list.length ? (
              <tr><td colSpan={6} className="msg">No matches.</td></tr>
            ) : (
              list.map((b) => {
                const p = pct(b.pct);
                return (
                  <tr className="row" key={b.id} onClick={() => setOpenName(b.name)}>
                    <td>{b.id}</td>
                    <td><strong>{b.name}</strong></td>
                    <td><span className="tag">{b.type || "\u2014"}</span></td>
                    <td className="cls">{b.cls || ""}</td>
                    <td>{b.ncomp}</td>
                    <td>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <div className="bar"><div style={{ width: `${p}%` }} /></div>
                        <span className="pctnum">{p}%</span>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </main>

      <div className={`overlay${openName ? " open" : ""}`} onClick={() => setOpenName(null)} />
      <aside className={`drawer${openName ? " open" : ""}`}>
        <div className="drawer-head">
          <div>
            <div className="drawer-title">{openName || "\u2014"}</div>
            <div className="drawer-meta">
              {detailError
                ? `Error loading detail (${detailError})`
                : detail
                ? `${detail.type} \u00b7 ${detail.cls} \u00b7 project ${detail.project} \u00b7 ${arr(detail.components).length} components \u00b7 ${detail.minDate} \u2192 ${detail.maxDate}`
                : "Loading\u2026"}
            </div>
          </div>
          <button className="x" onClick={() => setOpenName(null)}>×</button>
        </div>
        <div className="drawer-body">
          {derived && (
            <>
              <div className="section-title">Bridge — 2D side view from the realistic model ({detail.type})</div>
              {derived.elevSvg ? (
                <div
                  style={{ overflowX: "auto", padding: "6px 0 14px", marginBottom: 8 }}
                  dangerouslySetInnerHTML={{ __html: derived.elevSvg }}
                />
              ) : (
                <div className="cls" style={{ marginBottom: 10 }}>preview unavailable ({derived.elevError})</div>
              )}
              <div className="section-title">Component status by date (component_per, %)</div>
              <div className="pivot-wrap">
                <table className="pivot">
                  <thead>
                    <tr>
                      <th>Component</th>
                      {derived.dates.map((dt) => <th key={dt}>{dt}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {derived.comps.map((c, i) => {
                      const byDate = {};
                      arr(c.series).forEach((s) => (byDate[s.date] = s.pct));
                      return (
                        <tr key={i}>
                          <td className="comp">{c.component}</td>
                          {derived.dates.map((dt) =>
                            dt in byDate ? <td key={dt}>{pct(byDate[dt])}</td> : <td key={dt} className="cell0">·</td>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <div style={{ marginTop: 18, display: "flex", gap: 10 }}>
                <button className="btn" onClick={open3D}>Open in 3D →</button>
                <span className="cls" style={{ alignSelf: "center" }}>
                  Opens the {detail.type} model; the month bar tracks this progress.
                </span>
              </div>
            </>
          )}
        </div>
      </aside>
    </div>
  );
}
