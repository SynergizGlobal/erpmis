import React, { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import axios from "axios";
import CountUp from "react-countup";
import { PieChart, Pie, Cell, Tooltip } from "recharts";
import { ArrowLeft, Check, Download } from "lucide-react";
import Dashboard from "../Dashboard/Dashboard";
import { usePageTitle } from "../../context/PageTitleContext";
import "./design-overview.css";

const API_BASE_URL = process.env.REACT_APP_API_URL || "http://localhost:8080";

const GAD = "GAD of Bridges - New Lines";
const STRUCT = "Structural Drawings";
const SHEETS = "Project Sheets - New Lines";
const ARCH = "Architectural Drawings";
const TYPE_COLOR = { [GAD]: "#2f6bd8", [STRUCT]: "#8a5cc2", [SHEETS]: "#0e9aa7", [ARCH]: "#d9881f" };

/* ===================================================================== */

const sum = (rows) => rows.reduce((a, r) => a + r.count, 0);

// number of rows to merge, starting at row i; 0 when row i is already covered by the cell above
function spanOf(rows, i, keyOf) {
  const key = keyOf(rows[i]);
  if (i > 0 && keyOf(rows[i - 1]) === key) return 0;
  let n = 1;
  while (i + n < rows.length && keyOf(rows[i + n]) === key) n += 1;
  return n;
}

function StructureTable({ rows }) {
  const total = sum(rows);
  return (
    <section className="dz-card dz-structure">
      <h2 className="dz-card__h">No. of Drawings (Structurewise)</h2>
      <div className="dz-scroll">
        <table className="dz-table">
          <thead>
            <tr>
              <th>Structure type</th><th>Drawing type</th><th>Overall status</th>
              <th className="dz-num">Drawings</th><th className="dz-num">Structure total</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => {
              const bySt = spanOf(rows, i, (x) => x.structure);
              const byType = spanOf(rows, i, (x) => `${x.structure}|${x.type}`);
              return (
                <tr key={`${r.structure}|${r.type}|${r.status}`} className={bySt ? "dz-group" : ""}>
                  {bySt > 0 && <td rowSpan={bySt} className="dz-name">{r.structure}</td>}
                  {byType > 0 && (
                    <td rowSpan={byType}>
                      <i className="dz-dot" style={{ background: TYPE_COLOR[r.type] || "#94a3b8" }} />{r.type}
                    </td>
                  )}
                  <td><span className={`dz-pill${r.status === "Approved" ? "" : " is-review"}`}>{r.status}</span></td>
                  <td className="dz-num">{r.count}</td>
                  {bySt > 0 && <td rowSpan={bySt} className="dz-num dz-sub">{sum(rows.slice(i, i + bySt))}</td>}
                </tr>
              );
            })}
            {rows.length === 0 && <tr><td colSpan="5" className="dz-empty">No drawings.</td></tr>}
          </tbody>
          <tfoot>
            <tr><td colSpan="3">Grand total</td><td className="dz-num">{total}</td><td className="dz-num">{total}</td></tr>
          </tfoot>
        </table>
      </div>
    </section>
  );
}

function DesignType({ rows }) {
  const total = sum(rows);
  const types = Object.keys(TYPE_COLOR)
    .map((name) => ({ name, color: TYPE_COLOR[name], value: sum(rows.filter((r) => r.type === name)) }))
    .sort((a, b) => b.value - a.value);

  return (
    <section className="dz-card">
      <h2 className="dz-card__h">Design Type</h2>
      <div className="dz-donut">
        <div className="dz-ring">
          <PieChart width={190} height={190}>
            <Pie data={types} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={61} outerRadius={91}
              startAngle={90} endAngle={-270} stroke="#fff" strokeWidth={2}>
              {types.map((t) => <Cell key={t.name} fill={t.color} />)}
            </Pie>
            <Tooltip />
          </PieChart>
          <div className="dz-ring__t"><b><CountUp end={total} duration={1.2} /></b><span>No. of drawings</span></div>
        </div>
        <div className="dz-tiles">
          {types.map((t) => (
            <div key={t.name} className="dz-tile" style={{ "--c": t.color }}>
              <b>{t.value}</b>
              <small>{total ? ((t.value / total) * 100).toFixed(1) : 0}%</small>
              <span>{t.name}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function ReviewStatus({ rows, active, onPick }) {
  const biggest = Math.max(1, ...rows.map((r) => r.count));
  const groups = ["Approved", "Under Review"]
    .map((g) => ({ name: g, items: rows.filter((r) => r.group === g) }))
    .filter((g) => g.items.length > 0);
  const isOn = (r) => active && active.group === r.group && active.status === r.status;

  return (
    <section className="dz-card dz-review">
      <h2 className="dz-card__h">Drawing Review Status<small>Click a bar to filter Drawing Details</small></h2>
      <div className="dz-scroll dz-bars">
        {groups.map((g) => (
          <div key={g.name} className="dz-group-block">
            <div className="dz-group-title">{g.name}<small>{sum(g.items)}</small></div>
            {g.items.map((r) => (
              <button
                type="button"
                key={`${r.group}|${r.status}`}
                className={`dz-bar${isOn(r) ? " is-on" : ""}${active && !isOn(r) ? " is-dim" : ""}${g.name === "Approved" ? "" : " is-review"}`}
                onClick={() => onPick(isOn(r) ? null : { group: r.group, status: r.status })}
                aria-pressed={isOn(r)}
              >
                <span>{r.status}</span>
                <span className="dz-bar__track"><i style={{ width: `${(r.count / biggest) * 100}%` }} /></span>
                <b>{r.count}</b>
              </button>
            ))}
          </div>
        ))}
        {rows.length === 0 && <p className="dz-empty">No review data.</p>}
      </div>
    </section>
  );
}

function DrawingDetails({ rows, active, onClear }) {
  const download = (row) => {
    if (row.url) window.open(row.url, "_blank", "noopener");
    else window.alert("No file is linked to this drawing yet.");
  };

  return (
    <section className="dz-card">
      <h2 className="dz-card__h">
        Drawing Details
        <small>
          {active && (
            <button type="button" className="dz-chip" onClick={onClear}>
              {active.group}: {active.status} &times;
            </button>
          )}
          {rows.length} drawings
        </small>
      </h2>
      <div className="dz-scroll dz-details">
        <table className="dz-table">
          <thead>
            <tr>
              <th>Contract short name</th><th>Structure type</th><th>Structure name</th><th>Component</th>
              <th>Drawing name</th><th>Current status</th><th>Approval</th><th>File</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => {
              const byContract = spanOf(rows, i, (x) => x.contract);
              const bySt = spanOf(rows, i, (x) => `${x.contract}|${x.structure}`);
              return (
                <tr key={r.id}>
                  {byContract > 0 && <td rowSpan={byContract} className="dz-contract">{r.contract}</td>}
                  {bySt > 0 && <td rowSpan={bySt} className="dz-name">{r.structure}</td>}
                  <td>{r.name}</td>
                  <td>{r.component || "–"}</td>
                  <td>{r.drawing}</td>
                  <td>{r.currentStatus}</td>
                  <td>
                    {r.approved
                      ? <span className="dz-approved"><Check size={13} strokeWidth={3} aria-hidden="true" />Approved</span>
                      : <span className="dz-pill is-review">Under Review</span>}
                  </td>
                  <td>
                    {r.approved && (
                      <button type="button" className="dz-dl" onClick={() => download(r)}>
                        <Download size={13} strokeWidth={2.4} aria-hidden="true" />Download
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
            {rows.length === 0 && <tr><td colSpan="8" className="dz-empty">No drawings.</td></tr>}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default function Design() {
  const { saveRouteTitle } = usePageTitle();
  const location = useLocation();
  const navigate = useNavigate();

  const [projectId, setProjectId] = useState(null);
  const [projectName, setProjectName] = useState(() => sessionStorage.getItem("projectName") || "");

  /* ---------- GET PROJECT ID (PATH + SESSION) ---------- */
  useEffect(() => {
    const segments = location.pathname.split("/").filter(Boolean);
    const last = segments[segments.length - 1];
    const id = last && last !== "design" ? last : sessionStorage.getItem("projectId");

    if (id) {
      setProjectId(id);
      sessionStorage.setItem("projectId", id);
    }
  }, [location.pathname]);

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [pick, setPick] = useState(null); // {group, status} chosen on the review chart

  /* ---------- DESIGN DATA ---------- */
  useEffect(() => {
    if (!projectId) return undefined;
    let live = true;
    setLoading(true);
    setError("");
    axios.post(`${API_BASE_URL}/design/ajax/getDesignOverview`, { project_id_fk: projectId })
      .then((r) => { if (live) { setData(r.data); setPick(null); } })
      .catch(() => { if (live) setError("Could not load design data."); })
      .finally(() => { if (live) setLoading(false); });
    return () => { live = false; };
  }, [projectId]);

  const structureRows = useMemo(
    () => (data?.structurewise || []).map((r) => ({
      structure: r.structure_type_fk, type: r.drawing_type_fk, status: r.overall_status, count: Number(r.total),
    })),
    [data]
  );
  const detailRows = useMemo(
    () => (data?.details || []).map((r, i) => ({
      id: i,
      contract: r.contract_short_name || "",
      structure: r.structure_type_fk || "",
      name: r.structure_name || "",
      component: r.component || "",
      drawing: r.drawing_title || "",
      currentStatus: r.current_status || "",
      group: r.overall_status || "",
      approved: r.overall_status === "Approved",
      url: "", // file link: add when the backend provides it
    })),
    [data]
  );
  // review chart: counted from the same rows as Drawing Details
  const reviewRows = useMemo(() => {
    const m = new Map();
    detailRows.forEach((r) => {
      const k = `${r.group}|${r.currentStatus}`;
      m.set(k, { group: r.group, status: r.currentStatus, count: (m.get(k)?.count || 0) + 1 });
    });
    return [...m.values()].sort((a, b) => (a.group === b.group ? a.status.localeCompare(b.status) : a.group === "Approved" ? -1 : 1));
  }, [detailRows]);

  const shownDetails = useMemo(
    () => (pick ? detailRows.filter((r) => r.group === pick.group && r.currentStatus === pick.status) : detailRows),
    [detailRows, pick]
  );

  /* ---------- PROJECT NAME (same source as Execution Overview) ---------- */
  useEffect(() => {
    if (!projectId) return undefined;
    let live = true;
    axios.get(`${API_BASE_URL}`, { params: { projectId } })
      .then((r) => { if (live && r.data?.projectName) setProjectName(r.data.projectName); })
      .catch(() => { /* keep the name already shown */ });
    return () => { live = false; };
  }, [projectId]);

  // project name in the top bar, saved per route like Execution Overview
  useEffect(() => {
    if (projectName) saveRouteTitle(location.pathname, <>{projectName}</>);
  }, [projectName, location.pathname]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Dashboard>
      <div className="dz-page">
        <div className="dz-head">
          <h1>{projectName ? `${projectName} - Design` : "Design"}</h1>
          <button type="button" className="dz-back" onClick={() => navigate(`/Works?project_id=${projectId}`)}>
            <ArrowLeft size={14} strokeWidth={2.6} aria-hidden="true" />
            Back
          </button>
        </div>

        {loading && <p className="dz-empty">Loading...</p>}
        {!loading && error && <p className="dz-empty">{error}</p>}

        {!loading && !error && (
          <>
            <div className="dz-row">
              <StructureTable rows={structureRows} />
              <div className="dz-right">
                <DesignType rows={structureRows} />
                <ReviewStatus rows={reviewRows} active={pick} onPick={setPick} />
              </div>
            </div>

            <DrawingDetails rows={shownDetails} active={pick} onClear={() => setPick(null)} />
          </>
        )}
      </div>
    </Dashboard>
  );
}