import React, { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import axios from "axios";
import { ArrowLeft as ArrowLeftIcon, ChevronLeft, ChevronRight, Search as SearchIcon } from "lucide-react";
import Dashboard from "../Dashboard/Dashboard";
import { usePageTitle } from "../../context/PageTitleContext";
import { API_BASE_URL } from "../../config";
import "./utility-shifting-details.css";

// backend controller: GET /utility-shifting-details?projectId=...
const API = String(API_BASE_URL).replace(/\/+$/, "");

const errorText = (e) => e.response?.data?.error || e.response?.data?.message || e.message || "Request failed";
const cacheKey = (projectId) => `utility-shifting-details-cache:${projectId}`;

function cachedDetails(projectId) {
  try { return JSON.parse(localStorage.getItem(cacheKey(projectId))); } catch { return null; }
}

// tries each path in order; skips replies that are a web page (index.html) instead of JSON
async function getJson(paths, params) {
  let last;
  for (const p of paths) {
    const url = `${API}${p}`;
    try {
      const { data } = await axios.get(url, { params, withCredentials: true });
      if (typeof data === "string" && data.trim().startsWith("<")) {
        last = new Error(`${url} returned a web page, not JSON. The backend is not serving this URL.`);
        continue;
      }
      return data;
    } catch (e) {
      last = e;
    }
  }
  throw last;
}

async function fetchDetails(projectId) {
  const params = { projectId };
  // the page needs the list; the title is optional
  const [info, list] = await Promise.allSettled([
    getJson(["/execution/project-info"], params),
    getJson(["/utility-shifting-details", "/api/utility-shifting-details"], params),
  ]);
  if (list.status === "rejected") throw list.reason;
  if (!Array.isArray(list.value)) throw new Error("Unexpected response from the server (expected a JSON list)");
  const data = {
    projectName: info.value?.projectName ?? "",
    rows: list.value.map((r) => ({ ...r, kind: kindOf(r.utilityCategory) })),
  };
  try { localStorage.setItem(cacheKey(projectId), JSON.stringify(data)); } catch { /* ignore */ }
  return data;
}

function kindOf(category) {
  const c = String(category || "").toUpperCase();
  if (/\bEHT\b/.test(c)) return "EHT";
  if (/\bHT\b/.test(c)) return "HT";
  if (/\bLT\b/.test(c)) return "LT";
  if (c.includes("TRANSFORMER")) return "DT";
  return "Other";
}

const TYPES = [
  { key: "All", label: "All utilities" },
  { key: "HT", label: "HT lines" },
  { key: "EHT", label: "EHT lines" },
  { key: "LT", label: "LT lines" },
  { key: "DT", label: "Transformers" },
];
const PAGE_SIZE = 10;
const STATUS_CLASS = { Completed: "is-done", "In Progress": "is-prog", "Not Started": "is-ns" };
const SEARCH_KEYS = ["utilityType", "utilityCategory", "utilityDescription", "impactedChainage", "locationName", "status", "affectedStructures", "requirementStage"];
const fmtDate = (d) => {
  if (!d) return "";
  const x = new Date(d);
  return Number.isNaN(x.getTime()) ? String(d) : x.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
};

export default function UtilityShiftingDetails() {
  const { saveRouteTitle } = usePageTitle();
  const location = useLocation();
  const navigate = useNavigate();

  const [projectId, setProjectId] = useState(null);
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [type, setType] = useState("All");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);

  const rows = data?.rows ?? null;
  const projectName = sessionStorage.getItem("projectName");
  const title = projectName || data?.projectName || "";

  /* ---------- GET PROJECT ID (PATH + SESSION) ---------- */
  useEffect(() => {
    const segments = location.pathname.split("/").filter(Boolean);
    const last = segments[segments.length - 1];
    const projectName = sessionStorage.getItem("projectName");

    const id =
      last && last !== "utility-shifting-details"
        ? last
        : sessionStorage.getItem("projectId");

    if (id) {
      setProjectId(id);
      sessionStorage.setItem("projectId", id);
    } else {
      setError("Project ID not found");
    }

    saveRouteTitle(
      location.pathname,
      id ? `Utility Shifting Details - ${projectName}` : "Utility Shifting Details"
    );
  }, [location.pathname, saveRouteTitle]);

  /* ---------- LOAD UTILITY DETAILS (replaces Tableau iframe) ---------- */
  useEffect(() => {
    if (!projectId) return;
    let live = true;
    window.scrollTo(0, 0);
    setData(cachedDetails(projectId));
    setError(null);
    fetchDetails(projectId)
      // keep the shown data when nothing changed, so the page number is not reset
      .then((d) => live && setData((old) => (JSON.stringify(old) === JSON.stringify(d) ? old : d)))
      .catch((e) => live && setError(errorText(e)));
    return () => { live = false; };
  }, [projectId]);

  const kpis = useMemo(() => {
    if (!rows) return [];
    const n = (k) => rows.filter((r) => r.kind === k).length;
    return [
      { label: "Utilities listed", value: rows.length, color: "#0f2d5e" },
      { label: "Completed", value: rows.filter((r) => r.status === "Completed").length, color: "#2fa850" },
      { label: "In progress", value: rows.filter((r) => r.status === "In Progress").length, color: "#1456c0" },
      { label: "HT lines", value: n("HT"), color: "#c8102e" },
      { label: "LT lines", value: n("LT"), color: "#b26a00" },
      { label: "EHT lines", value: n("EHT"), color: "#5b2a9e" },
      { label: "Transformers", value: n("DT"), color: "#1c3f86" },
    ];
  }, [rows]);

  const shown = useMemo(() => {
    if (!rows) return [];
    const s = q.trim().toLowerCase();
    return rows.filter((r) => (type === "All" || r.kind === type)
      && (!s || SEARCH_KEYS.some((k) => String(r[k] ?? "").toLowerCase().includes(s))));
  }, [rows, type, q]);

  useEffect(() => { setPage(1); }, [type, q, rows]);

  const pages = Math.max(1, Math.ceil(shown.length / PAGE_SIZE));
  const cur = Math.min(page, pages);
  const from = (cur - 1) * PAGE_SIZE;
  const view = shown.slice(from, from + PAGE_SIZE);
  const nums = Array.from({ length: pages }, (_, k) => k + 1).filter((n) => n === 1 || n === pages || Math.abs(n - cur) <= 1);
  const items = nums.flatMap((n, k) => (k && n - nums[k - 1] > 1 ? ["gap" + n, n] : [n]));

  let body;
  if (error && !rows) {
    body = <div className="ud-page"><p className="ud-error">Could not load utility shifting details: {error}</p></div>;
  } else if (!rows) {
    body = <div className="ud-page"><p className="ud-note">Loading utility shifting details...</p></div>;
  } else {
    body = (
      <div className="ud-page">
        <div className="ud-head">
          <h1>{title ? `${title} - Utility Shifting Details` : "Utility Shifting Details"}</h1>
          {/* ---------- BACK BUTTON ---------- */}
          <button type="button" className="ud-up" onClick={() => navigate(`/Works?project_id=${projectId}`)}>
            <ArrowLeftIcon size={14} strokeWidth={2.6} aria-hidden="true" />
            Back
          </button>
        </div>

        {error && <p className="ud-error">Could not refresh, showing the last saved data: {error}</p>}

        <div className="ud-kpis">
          {kpis.map((k) => (
            <div key={k.label} className="ud-kpi" style={{ "--k": k.color }}>
              <span className="ud-kpi__l"><i />{k.label}</span>
              <b>{k.value}</b>
            </div>
          ))}
        </div>

        <section className="ud-card">
          <div className="ud-hd"><span className="ud-hd__t">Utility Details</span></div>

          <div className="ud-bar">
            <div className="ud-chips" role="group" aria-label="Filter by utility type">
              {TYPES.map((t) => (
                <button key={t.key} type="button" className={`ud-chip${type === t.key ? " is-on" : ""}`} aria-pressed={type === t.key} onClick={() => setType(t.key)}>
                  {t.label}
                </button>
              ))}
            </div>
            <label className="ud-search">
              <SearchIcon size={16} strokeWidth={2.2} aria-hidden="true" />
              <span className="ud-sr">Search utilities</span>
              <input type="text" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search chainage, location, utility" />
            </label>
          </div>

          <div className="ud-scroll">
            <table className="ud-table">
              <thead>
                <tr>
                  <th>S.No</th><th>Utility type</th><th>Utility category</th><th>Utility description</th><th>Impacted chainage</th>
                  <th>Location</th><th>Status</th><th>Affected structures</th><th>Requirement stage</th><th>Target date</th>
                </tr>
              </thead>
              <tbody>
                {view.map((r, i) => (
                  <tr key={`${r.id}-${from + i}`}>
                    <td className="ud-n">{from + i + 1}</td>
                    <td className="ud-b">{r.utilityType}</td>
                    <td className="ud-nw"><span className={`ud-tag is-${r.kind.toLowerCase()}`}>{r.kind}</span>{r.utilityCategory}</td>
                    <td>{r.utilityDescription}</td>
                    <td className="ud-nw">{r.impactedChainage}</td>
                    <td>{r.locationName}</td>
                    <td>{r.status && <span className={`ud-status ${STATUS_CLASS[r.status] || "is-ns"}`}><i />{r.status}</span>}</td>
                    <td>{r.affectedStructures}</td>
                    <td>{r.requirementStage && <span className="ud-pill">{r.requirementStage}</span>}</td>
                    <td className="ud-nw">{fmtDate(r.targetDate)}</td>
                  </tr>
                ))}
                {!view.length && <tr><td colSpan={10} className="ud-empty">{rows.length ? "No utilities match this filter." : "No utilities found for this project."}</td></tr>}
              </tbody>
            </table>
          </div>
          <div className="ud-foot">
            <span>{shown.length ? `Showing ${from + 1}-${from + view.length} of ${shown.length} utilities` : "No utilities"}{shown.length !== rows.length ? ` (filtered from ${rows.length})` : ""}</span>
            {pages > 1 && (
              <nav className="ud-pager" aria-label="Pagination">
                <button type="button" className="ud-pg" disabled={cur === 1} onClick={() => setPage(cur - 1)} aria-label="Previous page"><ChevronLeft size={16} strokeWidth={2.6} aria-hidden="true" /></button>
                {items.map((n) => (typeof n === "string"
                  ? <span key={n} className="ud-pg__gap">...</span>
                  : <button key={n} type="button" className={`ud-pg${n === cur ? " is-on" : ""}`} aria-current={n === cur ? "page" : undefined} onClick={() => setPage(n)}>{n}</button>))}
                <button type="button" className="ud-pg" disabled={cur === pages} onClick={() => setPage(cur + 1)} aria-label="Next page"><ChevronRight size={16} strokeWidth={2.6} aria-hidden="true" /></button>
              </nav>
            )}
          </div>
        </section>
      </div>
    );
  }

  return <Dashboard contracts={[]}>{body}</Dashboard>;
}