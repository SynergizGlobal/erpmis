import React, { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { useLocation } from "react-router-dom";
import Dashboard from "../Dashboard/Dashboard";
import { API_BASE_URL } from "../../config";
import { usePageTitle } from "../../context/PageTitleContext";

// ─── Constants & helpers ───────────────────────────────────────────────────────
const IMAGE_BASE =
  "https://pmis-clfprojects-er.org/erpmis/Rfi-Storage/uploads/siteImages/";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// "2026-11-29" is parsed as a LOCAL date (new Date("2026-11-29") would be UTC)
const parseDay = (v) => {
  if (!v) return null;
  const m = String(v).match(/^(\d{4})-(\d{2})-(\d{2})/);
  const d = m ? new Date(+m[1], +m[2] - 1, +m[3]) : new Date(v);
  if (isNaN(d)) return null;
  d.setHours(0, 0, 0, 0);
  return d;
};

const toDayKey = (d) =>
  d
    ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
    : "";

const fmtDay = (d) =>
  d ? `${String(d.getDate()).padStart(2, "0")}-${MONTHS[d.getMonth()]}-${d.getFullYear()}` : "—";

const isoWeek = (d) => {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  return Math.ceil(((t - yearStart) / 86400000 + 1) / 7);
};

const firstText = (...vals) =>
  vals.find((v) => v !== undefined && v !== null && String(v).trim() !== "");

// photos may arrive as an array (strings or { attachment }) or as a comma string
const toPhotoList = (p) =>
  Array.isArray(p)
    ? p
    : String(p ?? "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

const toUrl = (p) => {
  const f = typeof p === "string" ? p : p?.attachment || p?.url || "";
  if (!f) return "";
  if (/^https?:\/\//i.test(f)) return f;
  return IMAGE_BASE + String(f).trim().replace(/\\/g, "/").replace(/^\/+/, "");
};

const compKeyOf = (p) => `${p.component}||${p.element}`;
const compLabel = (component, element) => (element ? `${component} – ${element}` : component);
const naturalSort = (a, b) => String(a).localeCompare(String(b), undefined, { numeric: true });

const downloadUrl = (url) => {
  const a = document.createElement("a");
  a.href = url;
  a.download = decodeURIComponent(url.split("/").pop() || "photo");
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
};

// ─── Styles (scoped with the "sp-" prefix, injected by the component) ─────────
const CSS = `
/* ── Reset: keep the app's global button / input styles out of this page ── */
.sp-root, .sp-root * { box-sizing: border-box; }
.sp-root button {
  appearance: none; -webkit-appearance: none;
  margin: 0; padding: 0; border: none; border-radius: 0; box-shadow: none;
  background: none; color: inherit; font: inherit; line-height: 1.3;
  text-transform: none; letter-spacing: normal; text-align: left;
  width: auto; height: auto; min-width: 0; min-height: 0; cursor: pointer;
}
.sp-root button:disabled { cursor: not-allowed; }
.sp-root input, .sp-root select { font: inherit; margin: 0; height: auto; box-shadow: none; }
.sp-root .ti { font-size: 16px; line-height: 1; vertical-align: -2px; }

/* ── Page ── */
.sp-root .sp-page { padding: 18px 20px 28px; min-height: 100vh; background: #f3f6fb; color: #1e293b; font-size: 13px; }
.sp-root .sp-pageHead { display: flex; align-items: center; gap: 12px; margin-bottom: 14px; }
.sp-root .sp-pageIcon { width: 40px; height: 40px; border-radius: 10px; background: #e6f0fd; color: #1d5fae; display: flex; align-items: center; justify-content: center; }
.sp-root .sp-pageIcon .ti { font-size: 22px; }
.sp-root .sp-pageHead h2 { margin: 0; font-size: 18px; font-weight: 700; color: #0f172a; }
.sp-root .sp-pageHead p { margin: 2px 0 0; font-size: 12.5px; color: #64748b; }
.sp-root .sp-pageHead p strong { color: #1d5fae; }
.sp-root .sp-emptyCard { background: #fff; border: 1px solid #e5eaf2; border-radius: 12px; padding: 70px 20px; text-align: center; font-size: 15px; font-weight: 600; color: #64748b; }

.sp-root .sp-layout { display: grid; grid-template-columns: 260px minmax(0, 1fr); gap: 14px; align-items: start; }
@media (max-width: 900px) { .sp-root .sp-layout { grid-template-columns: 1fr; } }

/* ── Structure tree ── */
.sp-root .sp-sidebar { background: #fff; border: 1px solid #e5eaf2; border-radius: 12px; padding: 14px 10px; position: sticky; top: 12px; max-height: calc(100vh - 30px); display: flex; flex-direction: column; }
.sp-root .sp-sideTitle { font-weight: 700; font-size: 13.5px; color: #0f172a; margin: 0 6px 10px; }
.sp-root .sp-search { width: 100%; padding: 8px 10px 8px 30px; border: 1px solid #dbe3ee; border-radius: 8px; font-size: 12.5px; outline: none; margin-bottom: 8px; background: #fff url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='14' height='14' fill='none' stroke='%2394a3b8' stroke-width='2' viewBox='0 0 24 24'%3E%3Ccircle cx='11' cy='11' r='7'/%3E%3Cpath d='m20 20-3.5-3.5'/%3E%3C/svg%3E") no-repeat 10px center; }
.sp-root .sp-search:focus { border-color: #1d5fae; }
.sp-root .sp-tree { overflow-y: auto; flex: 1; padding-right: 2px; }
.sp-root .sp-treeType, .sp-root .sp-treeItem { width: 100%; display: flex; align-items: center; gap: 6px; border-radius: 7px; color: #1e293b; }
.sp-root .sp-treeType { padding: 7px 6px; font-weight: 700; font-size: 13px; margin-top: 2px; }
.sp-root .sp-treeItem { padding: 6px 8px 6px 30px; font-size: 12.5px; color: #334155; }
.sp-root .sp-treeType:hover, .sp-root .sp-treeItem:hover { background: #f1f5f9; }
.sp-root .sp-treeItemActive, .sp-root .sp-treeItemActive:hover { background: #e6f0fd; color: #0c447c; font-weight: 600; }
.sp-root .sp-treeName { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.sp-root .sp-treeCount { color: #64748b; font-weight: 500; font-size: 12px; }
.sp-root .sp-treeIcon { font-size: 15px; color: #64748b; }
.sp-root .sp-treeItemActive .sp-treeIcon { color: #1d5fae; }
.sp-root .sp-caret { font-size: 13px; color: #64748b; width: 14px; }
.sp-root .sp-folder { font-size: 17px; color: #2563eb; }

/* ── Main panel ── */
.sp-root .sp-main { background: #fff; border: 1px solid #e5eaf2; border-radius: 12px; min-width: 0; overflow: hidden; }
.sp-root .sp-structHead { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; padding: 14px 18px 12px; }
.sp-root .sp-structIcon { width: 38px; height: 38px; border-radius: 9px; background: #f1f5f9; color: #1d5fae; display: flex; align-items: center; justify-content: center; }
.sp-root .sp-structIcon .ti { font-size: 22px; }
.sp-root .sp-structText { flex: 1; min-width: 200px; }
.sp-root .sp-structName { font-size: 15.5px; font-weight: 700; color: #0f172a; }
.sp-root .sp-structSub { margin-top: 3px; font-size: 12px; color: #64748b; }
.sp-root .sp-structSub strong { color: #334155; font-weight: 600; }
.sp-root .sp-sep { margin: 0 10px; color: #cbd5e1; }
.sp-root .sp-totalPill { background: #f1f5f9; border: 1px solid #e2e8f0; color: #475569; border-radius: 8px; padding: 6px 12px; font-size: 12px; font-weight: 600; }
.sp-root .sp-totalPill strong { margin-left: 8px; color: #0f172a; font-size: 14px; }

.sp-root .sp-tabs { display: flex; gap: 6px; padding: 0 18px 12px; border-bottom: 1px solid #e5eaf2; flex-wrap: wrap; }
.sp-root .sp-tab { display: inline-flex; align-items: center; gap: 7px; padding: 7px 14px; border-radius: 8px; font-size: 12.5px; font-weight: 600; color: #475569; }
.sp-root .sp-tab:hover { background: #f1f5f9; color: #1d5fae; }
.sp-root .sp-tabActive, .sp-root .sp-tabActive:hover { background: #1d5fae; color: #fff; }
.sp-root .sp-tabBody { padding: 14px 18px 20px; }

/* ── Toolbar & controls ── */
.sp-root .sp-toolbar { display: flex; justify-content: space-between; align-items: flex-end; gap: 12px; flex-wrap: wrap; margin-bottom: 14px; }
.sp-root .sp-toolbarLeft, .sp-root .sp-toolbarRight { display: flex; gap: 12px; align-items: flex-end; flex-wrap: wrap; }
.sp-root .sp-field { display: flex; flex-direction: column; gap: 4px; font-size: 11.5px; font-weight: 600; color: #475569; }
.sp-root .sp-field select, .sp-root .sp-periodPick select, .sp-root .sp-dateRange input {
  padding: 6px 10px; border: 1px solid #dbe3ee; border-radius: 7px; font-size: 12.5px; color: #1e293b; background: #fff; outline: none; max-width: 300px; min-height: 32px;
}
.sp-root .sp-field select:focus, .sp-root .sp-dateRange input:focus { border-color: #1d5fae; }
.sp-root .sp-periodPick { display: flex; align-items: center; gap: 6px; }
.sp-root .sp-swapBtn { width: 30px; height: 30px; border-radius: 50%; border: 1px solid #dbe3ee; background: #fff; color: #1d5fae; display: inline-flex; align-items: center; justify-content: center; }
.sp-root .sp-swapBtn:hover { background: #e6f0fd; }
.sp-root .sp-dateRange { display: flex; align-items: center; gap: 6px; font-size: 12px; color: #475569; font-weight: 600; }

.sp-root .sp-chips { display: flex; gap: 6px; flex-wrap: wrap; }
.sp-root .sp-chip { border: 1px solid #dbe3ee; background: #fff; color: #334155; border-radius: 7px; padding: 5px 12px; font-size: 12px; font-weight: 600; }
.sp-root .sp-chip:hover { border-color: #1d5fae; color: #1d5fae; }
.sp-root .sp-chipActive, .sp-root .sp-chipActive:hover { background: #1d5fae; border-color: #1d5fae; color: #fff; }

.sp-root .sp-linkBtn { display: inline-flex; align-items: center; gap: 4px; color: #1d5fae; font-size: 12px; font-weight: 600; padding: 4px 8px; border-radius: 6px; }
.sp-root .sp-linkBtn:hover { background: #e6f0fd; }
.sp-root .sp-linkBtn .ti { font-size: 14px; }
.sp-root .sp-ghostBtn { display: inline-flex; align-items: center; gap: 4px; padding: 6px 12px; border: 1px solid #dbe3ee; border-radius: 7px; background: #fff; color: #1d5fae; font-size: 12.5px; font-weight: 600; }
.sp-root .sp-ghostBtn:hover:not(:disabled) { background: #e6f0fd; }
.sp-root .sp-primaryBtn { display: flex; align-items: center; justify-content: center; gap: 6px; width: 100%; margin-top: 14px; padding: 8px 14px; border-radius: 7px; background: #1d5fae; color: #fff; font-size: 12.5px; font-weight: 600; }
.sp-root .sp-primaryBtn:hover:not(:disabled) { background: #174f92; }
.sp-root .sp-ghostBtn:disabled, .sp-root .sp-primaryBtn:disabled { opacity: 0.45; }

.sp-root .sp-muted { color: #64748b; font-size: 12px; font-weight: 500; }
.sp-root .sp-empty { padding: 50px 20px; text-align: center; color: #64748b; font-size: 13.5px; }
.sp-root .sp-note { background: #fff7ed; border: 1px solid #fed7aa; color: #9a3412; border-radius: 8px; padding: 8px 12px; font-size: 12.5px; margin-bottom: 12px; }

/* ── Gallery ── */
.sp-root .sp-group { border: 1px solid #e5eaf2; border-radius: 10px; margin-bottom: 10px; overflow: hidden; }
.sp-root .sp-groupHead { display: flex; justify-content: space-between; align-items: center; gap: 8px; padding: 6px 10px; background: #f8fafc; }
.sp-root .sp-groupToggle { display: inline-flex; align-items: center; gap: 8px; font-size: 13px; color: #0f172a; padding: 4px 2px; }
.sp-root .sp-groupActions { display: flex; gap: 2px; }
.sp-root .sp-photoGrid { display: grid; grid-template-columns: repeat(auto-fill, minmax(160px, 1fr)); gap: 12px; padding: 12px; }
.sp-root .sp-photoCard { border: 1px solid #e5eaf2; border-radius: 8px; overflow: hidden; cursor: pointer; background: #fff; transition: box-shadow 0.2s ease, transform 0.2s ease; }
.sp-root .sp-photoCard:hover { box-shadow: 0 6px 16px rgba(15, 23, 42, 0.12); transform: translateY(-2px); }
.sp-root .sp-thumbWrap { position: relative; aspect-ratio: 4 / 3; background: #eef2f7; overflow: hidden; }
.sp-root .sp-thumb { width: 100%; height: 100%; object-fit: cover; display: block; transition: transform 0.35s ease; }
.sp-root .sp-photoCard:hover .sp-thumb, .sp-root .sp-tlCard:hover .sp-thumb { transform: scale(1.05); }
.sp-root .sp-zoomIcon { position: absolute; right: 6px; bottom: 6px; width: 24px; height: 24px; border-radius: 6px; background: rgba(15, 23, 42, 0.65); color: #fff; display: flex; align-items: center; justify-content: center; pointer-events: none; }
.sp-root .sp-zoomIcon .ti { font-size: 14px; }
.sp-root .sp-countBadge { position: absolute; left: 6px; top: 6px; background: rgba(29, 95, 174, 0.92); color: #fff; font-size: 11px; font-weight: 700; border-radius: 10px; padding: 2px 8px; }
.sp-root .sp-photoMeta { padding: 7px 9px; display: flex; flex-direction: column; gap: 2px; }
.sp-root .sp-photoDate { display: inline-flex; align-items: center; gap: 5px; font-size: 12px; font-weight: 600; color: #334155; }
.sp-root .sp-photoDate .ti { font-size: 14px; color: #64748b; }
.sp-root .sp-photoElem { font-size: 11.5px; color: #64748b; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

/* ── Compare ── */
.sp-root .sp-compareLayout { display: grid; grid-template-columns: minmax(0, 1fr) 260px; gap: 14px; align-items: start; }
@media (max-width: 1100px) { .sp-root .sp-compareLayout { grid-template-columns: 1fr; } }
.sp-root .sp-cmpStage { display: flex; align-items: stretch; border: 1px solid #e5eaf2; border-radius: 10px; padding: 14px; }
.sp-root .sp-cmpSide { flex: 1; min-width: 0; max-width: 560px; margin: 0 auto; display: flex; flex-direction: column; }
.sp-root .sp-cmpSideHead { text-align: center; font-weight: 700; font-size: 13px; color: #0f172a; margin-bottom: 8px; }
.sp-root .sp-cmpImgWrap { position: relative; aspect-ratio: 16 / 10; background: #eef2f7; border-radius: 8px; overflow: hidden; }
.sp-root .sp-cmpImg { width: 100%; height: 100%; object-fit: cover; cursor: zoom-in; display: block; }
.sp-root .sp-noImg { height: 100%; display: flex; align-items: center; justify-content: center; color: #64748b; font-size: 13px; }
.sp-root .sp-cmpPager { display: flex; justify-content: center; align-items: center; gap: 10px; margin-top: 8px; font-size: 12px; font-weight: 600; color: #475569; }
.sp-root .sp-cmpPager button { width: 26px; height: 26px; border-radius: 50%; border: 1px solid #dbe3ee; background: #fff; display: inline-flex; align-items: center; justify-content: center; color: #1d5fae; }
.sp-root .sp-cmpPager button:disabled { opacity: 0.4; }
.sp-root .sp-cmpCaption { text-align: center; font-size: 12.5px; color: #334155; margin-top: 8px; min-height: 18px; }
.sp-root .sp-cmpDivider { width: 40px; flex-shrink: 0; display: flex; align-items: center; justify-content: center; }
.sp-root .sp-cmpDivider span { width: 32px; height: 32px; border-radius: 50%; background: #fff; border: 1px solid #dbe3ee; box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08); display: flex; align-items: center; justify-content: center; color: #1d5fae; }

.sp-root .sp-summary { border: 1px solid #e5eaf2; border-radius: 10px; padding: 14px 16px; }
.sp-root .sp-summary h4 { margin: 0 0 12px; font-size: 13.5px; font-weight: 700; color: #0f172a; }
.sp-root .sp-summary dl { margin: 0; display: grid; grid-template-columns: 88px 1fr; gap: 8px 10px; font-size: 12px; }
.sp-root .sp-summary dt { color: #64748b; margin: 0; }
.sp-root .sp-summary dd { margin: 0; color: #1e293b; font-weight: 600; word-break: break-word; }

/* ── Timeline ── */
.sp-root .sp-timelineScroll { overflow-x: auto; padding: 4px 2px 10px; }
.sp-root .sp-timeline { display: inline-flex; gap: 16px; position: relative; padding-top: 8px; min-width: max-content; }
.sp-root .sp-timeline::before { content: ""; position: absolute; top: 14px; left: 85px; right: 85px; height: 2px; background: #c7d7ee; }
.sp-root .sp-tlNode { width: 170px; display: flex; flex-direction: column; align-items: center; position: relative; }
.sp-root .sp-tlDot { width: 14px; height: 14px; border-radius: 50%; background: #fff; border: 3px solid #1d5fae; z-index: 1; }
.sp-root .sp-tlLatest .sp-tlDot { background: #1d5fae; box-shadow: 0 0 0 4px #e6f0fd; }
.sp-root .sp-tlDate { margin-top: 8px; font-size: 12.5px; font-weight: 700; color: #0f172a; }
.sp-root .sp-tlWeek { font-size: 11px; color: #64748b; margin-bottom: 8px; }
.sp-root .sp-tlCard { width: 100%; border: 1px solid #e5eaf2; border-radius: 8px; overflow: hidden; cursor: pointer; background: #fff; }
.sp-root .sp-tlLatest .sp-tlCard { border: 2px solid #1d5fae; }
.sp-root .sp-tlCaption { padding: 7px 9px; font-size: 11.5px; color: #334155; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

/* ── Lightbox ── */
.sp-root .sp-lbOverlay { position: fixed; inset: 0; background: rgba(2, 6, 23, 0.9); z-index: 99999; display: flex; align-items: center; justify-content: center; padding: 20px; }
.sp-root .sp-lbInner { width: 100%; max-width: 1200px; max-height: 100%; display: flex; flex-direction: column; gap: 10px; }
.sp-root .sp-lbTop, .sp-root .sp-lbBottom { display: flex; justify-content: space-between; align-items: center; gap: 12px; color: #e2e8f0; font-size: 13px; }
.sp-root .sp-lbBottom > div { display: flex; flex-wrap: wrap; gap: 16px; }
.sp-root .sp-lbActions { display: flex; gap: 8px; }
.sp-root .sp-lbBtn { width: 36px; height: 36px; border-radius: 50%; background: rgba(255, 255, 255, 0.15); color: #fff; display: inline-flex; align-items: center; justify-content: center; }
.sp-root .sp-lbBtn:hover { background: rgba(255, 255, 255, 0.28); }
.sp-root .sp-lbStage { position: relative; display: flex; align-items: center; justify-content: center; min-height: 0; }
.sp-root .sp-lbImg { max-width: 100%; max-height: 76vh; object-fit: contain; border-radius: 10px; box-shadow: 0 20px 50px rgba(0, 0, 0, 0.4); }
.sp-root .sp-lbNav { position: absolute; top: 50%; transform: translateY(-50%); width: 46px; height: 46px; border-radius: 50%; background: rgba(255, 255, 255, 0.18); color: #fff; display: inline-flex; align-items: center; justify-content: center; }
.sp-root .sp-lbNav .ti { font-size: 24px; }
.sp-root .sp-lbNav:disabled { opacity: 0.25; }
.sp-root .sp-lbPrev { left: 10px; }
.sp-root .sp-lbNext { right: 10px; }
.sp-root .sp-lbCount { font-weight: 700; white-space: nowrap; }

`;

const TABS = [
  { id: "gallery", label: "Structure Photos", icon: "ti-photo" },
  { id: "compare", label: "Compare Photos", icon: "ti-arrows-left-right" },
  { id: "timeline", label: "Photo Timeline", icon: "ti-timeline" },
];

// ─── Component ────────────────────────────────────────────────────────────────
export default function SitePhotosByProjectLevel() {
  const location = useLocation();
  const { saveRouteTitle } = usePageTitle();

  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [projectId, setProjectId] = useState("");

  const [tab, setTab] = useState("gallery");

  // structure tree
  const [search, setSearch] = useState("");
  const [expandedTypes, setExpandedTypes] = useState({});
  const [selected, setSelected] = useState(null); // { type, structure }

  // gallery
  const [compFilter, setCompFilter] = useState("All");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [collapsedGroups, setCollapsedGroups] = useState({});

  // compare / timeline (component + element)
  const [activeKey, setActiveKey] = useState("");
  const [leftDay, setLeftDay] = useState("");
  const [rightDay, setRightDay] = useState("");
  const [leftIdx, setLeftIdx] = useState(0);
  const [rightIdx, setRightIdx] = useState(0);

  // full-screen viewer
  const [lightbox, setLightbox] = useState(null); // { items, index }

  // ─── Load ───────────────────────────────────────────────────────────────────
  useEffect(() => {
    const segments = location.pathname.split("/").filter(Boolean);
    const id = segments[segments.length - 1] || sessionStorage.getItem("projectId");
    const projectName = sessionStorage.getItem("projectName");

    saveRouteTitle(
      location.pathname,
      projectName ? `Site Photos - ${projectName}` : "Site Photos"
    );

    if (!id) return undefined;
    setProjectId(id);

    let cancelled = false;
    setLoading(true);

    axios
      .get(`${API_BASE_URL}/execution/site-photos-display`, { params: { projectId: id } })
      .then((res) => {
        if (!cancelled) setData(Array.isArray(res.data) ? res.data : []);
      })
      .catch((err) => {
        console.error(err);
        if (!cancelled) setData([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname]);

  // ─── One entry per photo ───────────────────────────────────────────────────
  const photos = useMemo(() => {
    const out = [];
    data.forEach((r, i) => {
      const day = parseDay(r.created_date);
      const base = {
        day,
        dayKey: toDayKey(day),
        section: r.section || "—",
        type: String(r.structure_type || "Others").trim(),
        structure: String(r.structure || "Unnamed structure").trim(),
        component: String(firstText(r.strip_chart_component, r.component_fk) ?? "General").trim(),
        element: String(firstText(r.strip_chart_component_id, r.component_id_fk) ?? "").trim(),
        activity: r.activity_name || "",
        desc: r.rfi_description || "",
      };
      toPhotoList(r.photos).forEach((p, j) => {
        const url = toUrl(p);
        if (url) out.push({ ...base, id: `${i}-${j}`, url });
      });
    });
    return out;
  }, [data]);

  // ─── Structure tree: type → structures ──────────────────────────────────────
  const tree = useMemo(() => {
    const q = search.trim().toLowerCase();
    const types = new Map();

    photos.forEach((p) => {
      if (q && !p.structure.toLowerCase().includes(q) && !p.type.toLowerCase().includes(q)) return;
      if (!types.has(p.type)) types.set(p.type, new Map());
      const s = types.get(p.type);
      s.set(p.structure, (s.get(p.structure) || 0) + 1);
    });

    return [...types.entries()]
      .sort((a, b) => naturalSort(a[0], b[0]))
      .map(([type, sMap]) => ({
        type,
        total: [...sMap.values()].reduce((a, b) => a + b, 0),
        structures: [...sMap.entries()]
          .sort((a, b) => naturalSort(a[0], b[0]))
          .map(([name, count]) => ({ name, count })),
      }));
  }, [photos, search]);

  // select the first structure once data arrives
  useEffect(() => {
    if (!selected && tree.length && tree[0].structures.length) {
      setSelected({ type: tree[0].type, structure: tree[0].structures[0].name });
      setExpandedTypes({ [tree[0].type]: true });
    }
  }, [tree, selected]);

  const selectStructure = (type, structure) => {
    setSelected({ type, structure });
    setCompFilter("All");
    setDateFrom("");
    setDateTo("");
    setCollapsedGroups({});
    setActiveKey("");
  };

  // ─── Photos of the selected structure ──────────────────────────────────────
  const structPhotos = useMemo(
    () =>
      selected
        ? photos.filter((p) => p.type === selected.type && p.structure === selected.structure)
        : [],
    [photos, selected]
  );

  const structSections = useMemo(
    () => [...new Set(structPhotos.map((p) => p.section).filter((s) => s && s !== "—"))].join(", "),
    [structPhotos]
  );

  const dateBounds = useMemo(() => {
    const keys = structPhotos.map((p) => p.dayKey).filter(Boolean).sort();
    return { min: keys[0] || "", max: keys[keys.length - 1] || "" };
  }, [structPhotos]);

  // ─── Gallery ───────────────────────────────────────────────────────────────
  const inDateRange = (p) => {
    if (!dateFrom && !dateTo) return true;
    if (!p.dayKey) return false;
    if (dateFrom && p.dayKey < dateFrom) return false;
    if (dateTo && p.dayKey > dateTo) return false;
    return true;
  };

  const datedStructPhotos = useMemo(
    () => structPhotos.filter(inDateRange),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [structPhotos, dateFrom, dateTo]
  );

  const componentCounts = useMemo(() => {
    const m = new Map();
    datedStructPhotos.forEach((p) => m.set(p.component, (m.get(p.component) || 0) + 1));
    return [...m.entries()].sort((a, b) => naturalSort(a[0], b[0]));
  }, [datedStructPhotos]);

  const galleryGroups = useMemo(() => {
    const list = datedStructPhotos
      .filter((p) => compFilter === "All" || p.component === compFilter)
      .sort((a, b) => (b.dayKey || "").localeCompare(a.dayKey || ""));
    const m = new Map();
    list.forEach((p) => {
      if (!m.has(p.component)) m.set(p.component, []);
      m.get(p.component).push(p);
    });
    return [...m.entries()].sort((a, b) => naturalSort(a[0], b[0]));
  }, [datedStructPhotos, compFilter]);

  // ─── Compare / Timeline: component + element keys ──────────────────────────
  const compKeys = useMemo(() => {
    const m = new Map();
    structPhotos.forEach((p) => {
      const k = compKeyOf(p);
      if (!m.has(k)) m.set(k, { key: k, component: p.component, label: compLabel(p.component, p.element), count: 0, dates: new Set() });
      m.get(k).count += 1;
      if (p.dayKey) m.get(k).dates.add(p.dayKey);
    });
    return [...m.values()].sort((a, b) => naturalSort(a.label, b.label));
  }, [structPhotos]);

  const effectiveKey = compKeys.some((k) => k.key === activeKey)
    ? activeKey
    : [...compKeys].sort((a, b) => b.dates.size - a.dates.size)[0]?.key || ""; // default: element with most photo dates

  const activeLabel = compKeys.find((k) => k.key === effectiveKey)?.label || "";

  // photos of the chosen component/element grouped per day (oldest → newest)
  const days = useMemo(() => {
    const m = new Map();
    structPhotos
      .filter((p) => compKeyOf(p) === effectiveKey && p.dayKey)
      .forEach((p) => {
        if (!m.has(p.dayKey)) m.set(p.dayKey, { dayKey: p.dayKey, day: p.day, photos: [] });
        m.get(p.dayKey).photos.push(p);
      });
    return [...m.values()].sort((a, b) => a.dayKey.localeCompare(b.dayKey));
  }, [structPhotos, effectiveKey]);

  const daysSig = days.map((d) => d.dayKey).join("|");

  // default comparison: previous date vs latest date
  useEffect(() => {
    if (!days.length) {
      setLeftDay("");
      setRightDay("");
      return;
    }
    setLeftDay(days[Math.max(0, days.length - 2)].dayKey);
    setRightDay(days[days.length - 1].dayKey);
    setLeftIdx(0);
    setRightIdx(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [effectiveKey, daysSig]);

  const leftData = days.find((d) => d.dayKey === leftDay);
  const rightData = days.find((d) => d.dayKey === rightDay);
  const leftPos = days.findIndex((d) => d.dayKey === leftDay);
  const rightPos = days.findIndex((d) => d.dayKey === rightDay);

  const canShift = (dir) =>
    leftPos >= 0 &&
    rightPos >= 0 &&
    Math.min(leftPos, rightPos) + dir >= 0 &&
    Math.max(leftPos, rightPos) + dir < days.length;

  const shiftPair = (dir) => {
    if (!canShift(dir)) return;
    setLeftDay(days[leftPos + dir].dayKey);
    setRightDay(days[rightPos + dir].dayKey);
    setLeftIdx(0);
    setRightIdx(0);
  };

  const swapSides = () => {
    setLeftDay(rightDay);
    setRightDay(leftDay);
    setLeftIdx(rightIdx);
    setRightIdx(leftIdx);
  };

  const gapDays =
    leftData && rightData ? Math.round(Math.abs(rightData.day - leftData.day) / 86400000) : null;

  const openInTab = (component, targetTab) => {
    const k = compKeys
      .filter((x) => x.component === component)
      .sort((a, b) => b.dates.size - a.dates.size)[0];
    if (k) setActiveKey(k.key);
    setTab(targetTab);
  };

  // ─── Lightbox ──────────────────────────────────────────────────────────────
  const openLightbox = (items, index = 0) => {
    if (items && items.length) setLightbox({ items, index });
  };

  const stepLightbox = (d) =>
    setLightbox((lb) =>
      lb ? { ...lb, index: Math.min(Math.max(lb.index + d, 0), lb.items.length - 1) } : lb
    );

  useEffect(() => {
    if (!lightbox) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") setLightbox(null);
      if (e.key === "ArrowRight") stepLightbox(1);
      if (e.key === "ArrowLeft") stepLightbox(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightbox]);

  // ─── Small render helpers ──────────────────────────────────────────────────
  const hideBroken = (e) => {
    e.currentTarget.style.visibility = "hidden";
  };

  const renderPhotoCard = (p, list, idx) => (
    <div key={p.id} className="sp-photoCard" onClick={() => openLightbox(list, idx)}>
      <div className="sp-thumbWrap">
        <img src={p.url} alt="" loading="lazy" className="sp-thumb" onError={hideBroken} />
        <span className="sp-zoomIcon"><i className="ti ti-maximize" /></span>
      </div>
      <div className="sp-photoMeta">
        <span className="sp-photoDate"><i className="ti ti-calendar" /> {fmtDay(p.day)}</span>
        {p.element && (
          <span className="sp-photoElem" title={p.element}>
            {p.element}
          </span>
        )}
      </div>
    </div>
  );

  const renderKeySelect = () => (
    <label className="sp-field">
      <span>Component / Element</span>
      <select value={effectiveKey} onChange={(e) => setActiveKey(e.target.value)}>
        {compKeys.map((k) => (
          <option key={k.key} value={k.key}>
            {k.label} ({k.count})
          </option>
        ))}
      </select>
    </label>
  );

  const renderDayOption = (d) => (
    <option key={d.dayKey} value={d.dayKey}>
      {fmtDay(d.day)} (Week {isoWeek(d.day)})
    </option>
  );

  const renderCompareSide = (dayData, idx, setIdx) => {
    const list = dayData?.photos || [];
    const p = list[Math.min(idx, list.length - 1)];
    return (
      <div className="sp-cmpSide">
        <div className="sp-cmpSideHead">
          {dayData ? `${fmtDay(dayData.day)} (Week ${isoWeek(dayData.day)})` : "—"}
        </div>
        <div className="sp-cmpImgWrap">
          {p ? (
            <>
              <img
                src={p.url}
                alt=""
                className="sp-cmpImg"
                onError={hideBroken}
                onClick={() => openLightbox(list, Math.min(idx, list.length - 1))}
              />
              <span className="sp-zoomIcon"><i className="ti ti-maximize" /></span>
            </>
          ) : (
            <div className="sp-noImg">No photo for this date</div>
          )}
        </div>
        {list.length > 1 && (
          <div className="sp-cmpPager">
            <button disabled={idx <= 0} onClick={() => setIdx(idx - 1)}><i className="ti ti-chevron-left" /></button>
            <span>
              {Math.min(idx, list.length - 1) + 1} / {list.length}
            </span>
            <button disabled={idx >= list.length - 1} onClick={() => setIdx(idx + 1)}><i className="ti ti-chevron-right" /></button>
          </div>
        )}
        <div className="sp-cmpCaption">{p?.activity || p?.desc || " "}</div>
      </div>
    );
  };

  // ─── Views ─────────────────────────────────────────────────────────────────
  const renderGallery = () => (
    <>
      <div className="sp-toolbar">
        <div className="sp-chips">
          <button
            className={`sp-chip ${compFilter === "All" ? "sp-chipActive" : ""}`}
            onClick={() => setCompFilter("All")}
          >
            All ({datedStructPhotos.length})
          </button>
          {componentCounts.map(([name, count]) => (
            <button
              key={name}
              className={`sp-chip ${compFilter === name ? "sp-chipActive" : ""}`}
              onClick={() => setCompFilter(name)}
            >
              {name} ({count})
            </button>
          ))}
        </div>

        <div className="sp-dateRange">
          <span>Photo Date</span>
          <input
            type="date"
            value={dateFrom}
            min={dateBounds.min}
            max={dateTo || dateBounds.max}
            onChange={(e) => setDateFrom(e.target.value)}
          />
          <span>–</span>
          <input
            type="date"
            value={dateTo}
            min={dateFrom || dateBounds.min}
            max={dateBounds.max}
            onChange={(e) => setDateTo(e.target.value)}
          />
          {(dateFrom || dateTo) && (
            <button
              className="sp-linkBtn"
              onClick={() => {
                setDateFrom("");
                setDateTo("");
              }}
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {galleryGroups.length === 0 ? (
        <div className="sp-empty">No photos for the selected filters</div>
      ) : (
        galleryGroups.map(([component, list]) => {
          const collapsed = collapsedGroups[component];
          return (
            <div key={component} className="sp-group">
              <div className="sp-groupHead">
                <button
                  className="sp-groupToggle"
                  onClick={() =>
                    setCollapsedGroups((prev) => ({ ...prev, [component]: !prev[component] }))
                  }
                >
                  <i className={`ti ti-chevron-${collapsed ? "right" : "down"} sp-caret`} />
                  <strong>{component}</strong>
                  <span className="sp-muted">({list.length} Photos)</span>
                </button>
                <div className="sp-groupActions">
                  <button className="sp-linkBtn" onClick={() => openInTab(component, "compare")}>
                    <i className="ti ti-arrows-left-right" /> Compare
                  </button>
                  <button className="sp-linkBtn" onClick={() => openInTab(component, "timeline")}>
                    <i className="ti ti-timeline" /> Timeline
                  </button>
                </div>
              </div>
              {!collapsed && (
                <div className="sp-photoGrid">
                  {list.map((p, i) => renderPhotoCard(p, list, i))}
                </div>
              )}
            </div>
          );
        })
      )}
    </>
  );

  const renderCompare = () => {
    if (!compKeys.length) return <div className="sp-empty">No photos for this structure</div>;

    return (
      <>
        <div className="sp-toolbar">
          <div className="sp-toolbarLeft">
            {renderKeySelect()}
            <label className="sp-field">
              <span>Compare Period</span>
              <div className="sp-periodPick">
                <select
                  value={leftDay}
                  onChange={(e) => {
                    setLeftDay(e.target.value);
                    setLeftIdx(0);
                  }}
                >
                  {days.map(renderDayOption)}
                </select>
                <button className="sp-swapBtn" onClick={swapSides} title="Swap">
                  <i className="ti ti-arrows-left-right" />
                </button>
                <select
                  value={rightDay}
                  onChange={(e) => {
                    setRightDay(e.target.value);
                    setRightIdx(0);
                  }}
                >
                  {days.map(renderDayOption)}
                </select>
              </div>
            </label>
          </div>
          <div className="sp-toolbarRight">
            <button className="sp-ghostBtn" disabled={!canShift(-1)} onClick={() => shiftPair(-1)}>
              <i className="ti ti-chevron-left" /> Previous
            </button>
            <button className="sp-ghostBtn" disabled={!canShift(1)} onClick={() => shiftPair(1)}>
              Next <i className="ti ti-chevron-right" />
            </button>
          </div>
        </div>

        {days.length < 2 && (
          <div className="sp-note">
            Only one photo date is available for {activeLabel}. Photos from at least two dates are
            needed for a side-by-side comparison.
          </div>
        )}

        <div className="sp-compareLayout">
          <div className="sp-cmpStage">
            {renderCompareSide(leftData, leftIdx, setLeftIdx)}
            {days.length > 1 && (<>
            <div className="sp-cmpDivider">
              <span><i className="ti ti-arrows-left-right" /></span>
            </div>
            {renderCompareSide(rightData, rightIdx, setRightIdx)}
            </>)}
          </div>

          <aside className="sp-summary">
            <h4>Progress Summary</h4>
            <dl>
              <dt>Component</dt>
              <dd>{activeLabel || "—"}</dd>
              <dt>From</dt>
              <dd>{leftData ? `${fmtDay(leftData.day)} (Week ${isoWeek(leftData.day)})` : "—"}</dd>
              <dt>To</dt>
              <dd>{rightData ? `${fmtDay(rightData.day)} (Week ${isoWeek(rightData.day)})` : "—"}</dd>
              <dt>Gap</dt>
              <dd>{gapDays !== null ? `${gapDays} day${gapDays === 1 ? "" : "s"}` : "—"}</dd>
              <dt>Photos</dt>
              <dd>
                {leftData?.photos.length || 0} → {rightData?.photos.length || 0}
              </dd>
              <dt>Work Stage</dt>
              <dd>{rightData?.photos[0]?.activity || "—"}</dd>
              <dt>Description</dt>
              <dd>{rightData?.photos[0]?.desc || "—"}</dd>
            </dl>
            <button
              className="sp-primaryBtn"
              disabled={!leftData && !rightData}
              onClick={() => {
                const l = leftData?.photos[Math.min(leftIdx, (leftData?.photos.length || 1) - 1)];
                const r = rightData?.photos[Math.min(rightIdx, (rightData?.photos.length || 1) - 1)];
                [l, r].filter(Boolean).forEach((p) => downloadUrl(p.url));
              }}
            >
              <i className="ti ti-download" /> Download Both
            </button>
          </aside>
        </div>
      </>
    );
  };

  const renderTimeline = () => {
    if (!compKeys.length) return <div className="sp-empty">No photos for this structure</div>;

    return (
      <>
        <div className="sp-toolbar">
          <div className="sp-toolbarLeft">{renderKeySelect()}</div>
          <div className="sp-muted">
            {days.length} date{days.length === 1 ? "" : "s"} ·{" "}
            {days.reduce((a, d) => a + d.photos.length, 0)} photos
          </div>
        </div>

        {days.length === 0 ? (
          <div className="sp-empty">No dated photos for this component</div>
        ) : (
          <div className="sp-timelineScroll">
            <div className="sp-timeline">
              {days.map((d, i) => {
                const first = d.photos[0];
                const latest = i === days.length - 1;
                return (
                  <div key={d.dayKey} className={`sp-tlNode ${latest ? "sp-tlLatest" : ""}`}>
                    <div className="sp-tlDot" />
                    <div className="sp-tlDate">{fmtDay(d.day)}</div>
                    <div className="sp-tlWeek">(Week {isoWeek(d.day)})</div>
                    <div className="sp-tlCard" onClick={() => openLightbox(d.photos, 0)}>
                      <div className="sp-thumbWrap">
                        <img src={first.url} alt="" loading="lazy" className="sp-thumb" onError={hideBroken} />
                        {d.photos.length > 1 && <span className="sp-countBadge">+{d.photos.length - 1}</span>}
                        <span className="sp-zoomIcon"><i className="ti ti-maximize" /></span>
                      </div>
                      <div className="sp-tlCaption" title={first.activity || first.desc}>
                        {first.activity || first.desc || "—"}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </>
    );
  };

  // ─── Page ──────────────────────────────────────────────────────────────────
  const lbPhoto = lightbox ? lightbox.items[lightbox.index] : null;

  return (
    <Dashboard>
      <div className="sp-root">
      <style>{CSS}</style>
      <div className="sp-page">
        <div className="sp-pageHead">
          <div className="sp-pageIcon"><i className="ti ti-camera" /></div>
          <div>
            <h2>Site Photos – Structure Gallery</h2>
            <p>
              View site photos by structure, component and element · Project ID{" "}
              <strong>{projectId || "—"}</strong>
            </p>
          </div>
        </div>

        {loading ? (
          <div className="sp-emptyCard">Loading site photos...</div>
        ) : photos.length === 0 ? (
          <div className="sp-emptyCard">No Site Photos Available</div>
        ) : (
          <div className="sp-layout">
            {/* ── Structure tree ── */}
            <aside className="sp-sidebar">
              <div className="sp-sideTitle">Structures</div>
              <input
                className="sp-search"
                placeholder="Search structure (e.g., MNB 25)"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <div className="sp-tree">
                {tree.length === 0 && <div className="sp-muted">No match</div>}
                {tree.map((t) => {
                  const open = search ? true : !!expandedTypes[t.type];
                  return (
                    <div key={t.type}>
                      <button
                        className="sp-treeType"
                        onClick={() =>
                          setExpandedTypes((prev) => ({ ...prev, [t.type]: !prev[t.type] }))
                        }
                      >
                        <i className={`ti ti-chevron-${open ? "down" : "right"} sp-caret`} />
                        <i className={`ti ${open ? "ti-folder-open" : "ti-folder"} sp-folder`} />
                        <span className="sp-treeName">{t.type}</span>
                        <span className="sp-treeCount">({t.total})</span>
                      </button>
                      {open &&
                        t.structures.map((s) => {
                          const active =
                            selected?.type === t.type && selected?.structure === s.name;
                          return (
                            <button
                              key={s.name}
                              className={`sp-treeItem ${active ? "sp-treeItemActive" : ""}`}
                              onClick={() => selectStructure(t.type, s.name)}
                              title={s.name}
                            >
                              <i className="ti ti-building-bridge-2 sp-treeIcon" />
                              <span className="sp-treeName">{s.name}</span>
                              <span className="sp-treeCount">({s.count})</span>
                            </button>
                          );
                        })}
                    </div>
                  );
                })}
              </div>
            </aside>

            {/* ── Main panel ── */}
            <section className="sp-main">
              {selected && (
                <div className="sp-structHead">
                  <div className="sp-structIcon"><i className="ti ti-building-bridge-2" /></div>
                  <div className="sp-structText">
                    <div className="sp-structName">{selected.structure}</div>
                    <div className="sp-structSub">
                      {structSections && (
                        <>
                          Section : <strong>{structSections}</strong>
                          <span className="sp-sep">|</span>
                        </>
                      )}
                      Structure Type : <strong>{selected.type}</strong>
                    </div>
                  </div>
                  <div className="sp-totalPill">
                    Total Photos <strong>{structPhotos.length}</strong>
                  </div>
                </div>
              )}

              <div className="sp-tabs">
                {TABS.map((t) => (
                  <button
                    key={t.id}
                    className={`sp-tab ${tab === t.id ? "sp-tabActive" : ""}`}
                    onClick={() => setTab(t.id)}
                  >
                    <i className={`ti ${t.icon}`} /> {t.label}
                  </button>
                ))}
              </div>

              <div className="sp-tabBody">
                {tab === "gallery" && renderGallery()}
                {tab === "compare" && renderCompare()}
                {tab === "timeline" && renderTimeline()}
              </div>
            </section>
          </div>
        )}
      </div>

      {/* ── Full-screen viewer ── */}
      {lbPhoto && (
        <div className="sp-lbOverlay" onClick={() => setLightbox(null)}>
          <div className="sp-lbInner" onClick={(e) => e.stopPropagation()}>
            <div className="sp-lbTop">
              <div className="sp-lbInfo">
                <strong>{lbPhoto.structure}</strong> · {compLabel(lbPhoto.component, lbPhoto.element)} ·{" "}
                {fmtDay(lbPhoto.day)}
                {lbPhoto.day && ` (Week ${isoWeek(lbPhoto.day)})`}
              </div>
              <div className="sp-lbActions">
                <button className="sp-lbBtn" onClick={() => downloadUrl(lbPhoto.url)} title="Download">
                  <i className="ti ti-download" />
                </button>
                <button className="sp-lbBtn" onClick={() => setLightbox(null)} title="Close">
                  <i className="ti ti-x" />
                </button>
              </div>
            </div>

            <div className="sp-lbStage">
              <button
                className={`sp-lbNav sp-lbPrev`}
                disabled={lightbox.index === 0}
                onClick={() => stepLightbox(-1)}
              >
                <i className="ti ti-chevron-left" />
              </button>
              <img src={lbPhoto.url} alt="" className="sp-lbImg" />
              <button
                className={`sp-lbNav sp-lbNext`}
                disabled={lightbox.index === lightbox.items.length - 1}
                onClick={() => stepLightbox(1)}
              >
                <i className="ti ti-chevron-right" />
              </button>
            </div>

            <div className="sp-lbBottom">
              <div>
                {lbPhoto.section && lbPhoto.section !== "—" && (
                  <span>
                    <b>Section:</b> {lbPhoto.section}
                  </span>
                )}
                {lbPhoto.activity && (
                  <span>
                    <b>Activity:</b> {lbPhoto.activity}
                  </span>
                )}
                {lbPhoto.desc && (
                  <span>
                    <b>Description:</b> {lbPhoto.desc}
                  </span>
                )}
              </div>
              <span className="sp-lbCount">
                {lightbox.index + 1} / {lightbox.items.length}
              </span>
            </div>
          </div>
        </div>
      )}
      </div>
    </Dashboard>
  );
}