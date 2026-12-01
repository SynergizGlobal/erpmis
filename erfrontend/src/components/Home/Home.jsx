import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import styles from "./Home.module.css";
import { API_BASE_URL } from "../../config";

import projectIcon from "../../assets/images/icons/briefcase.png";
import lengthIcon from "../../assets/images/icons/ruler.png";
import commissionedIcon from "../../assets/images/icons/badge.png";
import erLogo from "../../assets/images/er-logo.png";

/* ---------- Fixed values ---------- */

// Fixed total length (Godda–Mahagama New BG Line)
const TOTAL_LENGTH_KM = 27.561;

/* ---------- Export / report helpers ---------- */

const pickVal = (obj, ...keys) => {
    for (const k of keys) {
        if (obj && obj[k] !== undefined && obj[k] !== null && obj[k] !== "") return obj[k];
    }
    return undefined;
};

// Group structure rows of ONE project into "major item" rows.
const groupMajorItems = (rows) => {
    const grouped = {};
    rows.forEach(p => {
        const key = pickVal(p, "structure_type", "structureType") || "Others";
        if (!grouped[key]) {
            grouped[key] = { item: key, unit: pickVal(p, "unit", "unitName") || "", scope: 0, completed: 0, fp: undefined, tdc: "" };
        }
        grouped[key].scope += parseFloat(pickVal(p, "scope") || 0) || 0;
        grouped[key].completed += parseFloat(pickVal(p, "completed") || 0) || 0;
        const fp = pickVal(p, "financial_progress", "financialProgress");
        if (fp !== undefined) grouped[key].fp = fp;
        const tdc = pickVal(p, "revised_target_date", "revisedTargetDate");
        if (tdc) grouped[key].tdc = tdc;
    });
    return Object.values(grouped).map(r => {
        const fp = r.fp !== undefined ? parseFloat(r.fp) : (r.scope > 0 ? (r.completed / r.scope) * 100 : 0);
        return { ...r, progress: isNaN(fp) ? "0.00" : fp.toFixed(2) };
    });
};

const todayStamp = () => {
    const d = new Date();
    const pad = n => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

const csvCell = (v) => {
    const s = v === undefined || v === null ? "" : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

const escapeHtml = (v) =>
    String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// Project-type filter pills, in the order of the client's design.
// `match` decides which project types (from the DB) fall under each pill.
const PROJECT_TYPE_PILLS = [
    { key: "all",      label: "All" },
    { key: "newline",  label: "New Line",         match: ["newline"] },
    { key: "doubling", label: "Doubling",         match: ["doubling"] },
    { key: "multi",    label: "Multi Tracking",   match: ["multitracking", "tripling", "quadrupling"] },
    { key: "elec",     label: "Electrification",  match: ["electrification"] },
    { key: "gauge",    label: "Gauge Conversion", match: ["gaugeconversion"] },
    { key: "yard",     label: "Yard & Others",    match: ["yard", "other", "station", "special"] },
];

// "New Lines" -> "newline", "Gauge Conversion" -> "gaugeconversion"
const normalizeTypeName = (name) =>
    String(name || "").toLowerCase().replace(/[^a-z]/g, "").replace(/s$/, "");


export default function Home() {

    const navigate = useNavigate();

    const [usersByType, setUsersByType] = useState([]);
    const [usersLoading, setUsersLoading] = useState(true);
    const [dataLoading, setDataLoading] = useState(true);

    const loginUser = JSON.parse(localStorage.getItem("user")) || {};

    const [projects, setProjects] = useState([]);
    const [projectTypes, setProjectTypes] = useState([]);
    const [projectListByType, setProjectListByType] = useState([]);

    // Dashboard filters (top bar)
    const [typeFilter, setTypeFilter] = useState("all");
    const [projectFilter, setProjectFilter] = useState("");

    // Still needed: decides whether the logged-in user is a Team Leader / contractor
    // and which contracts they see on the "My Contracts" page.
    useEffect(() => {
        fetch(`${API_BASE_URL}/projects/api/usersByType`, {
            credentials: "include"
        })
            .then(res => res.json())
            .then(data => setUsersByType(Array.isArray(data) ? data : []))
            .catch(err => console.error(err))
            .finally(() => setUsersLoading(false));
    }, []);

    useEffect(() => {
        setDataLoading(true);
        Promise.all([
            fetch(`${API_BASE_URL}/projects/api/projectTypes`).then(r => r.json()),
            fetch(`${API_BASE_URL}/projects/api/getProjectList`).then(r => r.json()),
            fetch(`${API_BASE_URL}/projects/api/getProjectListByType`).then(r => r.json()),
        ])
            .then(([types, projs, byType]) => {
                setProjectTypes(Array.isArray(types) ? types : []);
                setProjects(Array.isArray(projs) ? projs : []);
                setProjectListByType(Array.isArray(byType) ? byType : []);
            })
            .catch(err => console.error(err))
            .finally(() => setDataLoading(false));
    }, []);

    const pick = (obj, ...keys) => {
        for (const k of keys) {
            if (obj && obj[k] !== undefined && obj[k] !== null && obj[k] !== "") {
                return obj[k];
            }
        }
        return undefined;
    };

    const isPmsUser = (u) => {
        const desig = (pick(u, "designation") || "").toUpperCase().replace(/\s/g, "");
        const org = String(pick(u, "organization", "organisation") || "").toUpperCase();

        return desig === "TEAMLEADER" || org.startsWith("CON");
    };

    const resolveRealProjectId = (projectDetail) => {
        if (!projectDetail) return undefined;

        const wantedId = pick(projectDetail, "project_id", "projectId");
        const wantedName = pick(projectDetail, "project_name", "projectName");

        const byName = wantedName
            ? projects.find(p => pick(p, "project_name", "projectName") === wantedName)
            : undefined;

        if (byName) return pick(byName, "project_id", "projectId");

        const byId = wantedId
            ? projects.find(p => String(pick(p, "project_id", "projectId")) === String(wantedId))
            : undefined;

        if (byId) return pick(byId, "project_id", "projectId");

        return wantedId;
    };

    const projectTypeIdByProjectId = useMemo(() => {
        const map = {};
        projects.forEach(p => {
            const pid = pick(p, "project_id", "projectId");
            if (pid) map[pid] = pick(p, "project_type_id_fk", "project_type_id", "projectTypeIdFk", "projectTypeId");
        });
        return map;
    }, [projects]);

    const projectTypeNameById = useMemo(() => {
        const map = {};
        projectTypes.forEach(t => {
            const id = pick(t, "id", "project_type_id");
            const name = pick(t, "name", "project_type_name", "type_name");
            if (id != null) map[id] = name || "Unknown Type";
        });
        return map;
    }, [projectTypes]);

    const projectTypeNameByProjectId = useMemo(() => {
        const map = {};
        Object.entries(projectTypeIdByProjectId).forEach(([pid, typeId]) => {
            map[pid] = projectTypeNameById[typeId] || "Unknown Type";
        });
        return map;
    }, [projectTypeIdByProjectId, projectTypeNameById]);

    // Projects after the top-bar filters (project dropdown + type pill)
    const filteredProjects = useMemo(() => {
        const pill = PROJECT_TYPE_PILLS.find(p => p.key === typeFilter);

        return projects.filter(p => {
            const pid = pick(p, "project_id", "projectId");

            if (projectFilter && String(pid) !== String(projectFilter)) return false;

            if (!pill || !pill.match) return true;

            const typeName = normalizeTypeName(
                pick(p, "project_type_name", "projectTypeName") || projectTypeNameByProjectId[pid]
            );
            return pill.match.some(m => typeName.includes(m));
        });
    }, [projects, typeFilter, projectFilter, projectTypeNameByProjectId]);

    // Only show pills for project types that actually have projects.
    // With a single type (e.g. only New Lines) the row is hidden entirely.
    const availablePills = useMemo(() => {
        const typeNames = projects.map(p => {
            const pid = pick(p, "project_id", "projectId");
            return normalizeTypeName(
                pick(p, "project_type_name", "projectTypeName") || projectTypeNameByProjectId[pid]
            );
        });

        return PROJECT_TYPE_PILLS.filter(pill =>
            !pill.match || typeNames.some(t => pill.match.some(m => t.includes(m)))
        );
    }, [projects, projectTypeNameByProjectId]);

    const showTypeRow = availablePills.length > 2; // "All" + at least two real types

    const globalStats = useMemo(() => {
        const commissioned = filteredProjects.reduce((a, p) => a + Number(p.commissioned_length || 0), 0);

        return {
            total: filteredProjects.length,
            totalLength: TOTAL_LENGTH_KM.toFixed(3),
            commissioned: commissioned.toFixed(2),
            inProgress: Math.max(TOTAL_LENGTH_KM - commissioned, 0).toFixed(3),
        };
    }, [filteredProjects]);

    // Projects per user (used for the Team Leader "My Contracts" page)
    const userProjectsMap = useMemo(() => {
        const map = {};

        const addProject = (userId, project) => {
            if (!map[userId]) map[userId] = [];

            const exists = map[userId].some(
                p =>
                    p.project_name === project.project_name &&
                    p.project_type_name === project.project_type_name
            );

            if (!exists) map[userId].push(project);
        };

        usersByType.forEach(user => {
            const projName = pick(user, "projectName", "project_name");
            if (!projName) return;

            const uid = pick(user, "userId", "user_id");

            addProject(uid, {
                project_id: pick(user, "projectId", "project_id"),
                project_name: projName,
                project_type_name: pick(user, "projectTypeName", "project_type_name"),
                project_type_id_fk: pick(
                    user,
                    "projectTypeIdFk",
                    "projectTypeId",
                    "project_type_id_fk",
                    "project_type_id"
                )
            });
        });

        return map;
    }, [usersByType]);

    /* ---------- Export / Generate Report ---------- */

    // One entry per project currently shown on the dashboard, with its major items.
    const buildReportData = () =>
        filteredProjects.map(p => {
            const pid = pick(p, "project_id", "projectId");
            const pname = pick(p, "project_name", "projectName") || "";
            const rows = (projectListByType || []).filter(r => {
                const rid = pick(r, "project_id", "projectId");
                const rname = pick(r, "project_name", "projectName");
                return String(rid) === String(pid) || (rname && rname === pname);
            });
            return {
                id: pid,
                name: pname,
                type: pick(p, "project_type_name", "projectTypeName") || projectTypeNameByProjectId[pid] || "",
                length: TOTAL_LENGTH_KM.toFixed(3),
                commissioned: Number(p.commissioned_length || 0).toFixed(2),
                items: groupMajorItems(rows),
            };
        });

    // Export: CSV file that opens directly in Excel
    const handleExport = () => {
        const data = buildReportData();
        const lines = [];
        lines.push(["ER PMIS - Project Management Dashboard"]);
        lines.push(["Eastern Railway - Godda-Mahagama New BG Line Project"]);
        lines.push(["Generated on", new Date().toLocaleString("en-IN")]);
        lines.push([]);
        lines.push(["SUMMARY"]);
        lines.push(["Total Projects", globalStats.total]);
        lines.push(["Total Length (km)", globalStats.totalLength]);
        lines.push(["Commissioned (km)", globalStats.commissioned]);
        lines.push(["In Progress (km)", globalStats.inProgress]);
        lines.push([]);
        lines.push(["PROJECTS"]);
        lines.push(["Project ID", "Project Name", "Project Type", "Length (km)", "Commissioned (km)"]);
        data.forEach(p => lines.push([p.id, p.name, p.type, p.length, p.commissioned]));
        lines.push([]);
        lines.push(["STATUS OF MAJOR ITEMS"]);
        lines.push(["Project", "Item", "Unit", "Scope", "Completed", "Progress %", "TDC"]);
        data.forEach(p => {
            if (p.items.length === 0) lines.push([p.name, "No data"]);
            p.items.forEach(i => lines.push([p.name, i.item, i.unit, i.scope, i.completed, i.progress, i.tdc]));
        });

        // BOM so Excel shows the "–" and Hindi correctly
        const csv = "\uFEFF" + lines.map(r => r.map(csvCell).join(",")).join("\r\n");
        const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
        const a = document.createElement("a");
        a.href = url;
        a.download = `ER_PMIS_Dashboard_${todayStamp()}.csv`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    };

    // Generate Report: printable page -> Print / Save as PDF
    const handleGenerateReport = () => {
        const data = buildReportData();
        const win = window.open("", "_blank");
        if (!win) {
            alert("Please allow pop-ups for this site to generate the report.");
            return;
        }
        const logoUrl = new URL(erLogo, window.location.href).href;
        const generated = new Date().toLocaleString("en-IN", {
            day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: true,
        });

        const projectSections = data.map(p => `
            <h3>${escapeHtml(p.name)}</h3>
            <p class="meta">${escapeHtml(p.type)} &nbsp;|&nbsp; Length: ${p.length} km &nbsp;|&nbsp; Commissioned: ${p.commissioned} km</p>
            <table>
              <thead><tr><th>Item</th><th>Unit</th><th class="n">Scope</th><th class="n">Completed</th><th class="n">Progress %</th><th>TDC</th></tr></thead>
              <tbody>
                ${p.items.length === 0
                    ? `<tr><td colspan="6" class="empty">No data</td></tr>`
                    : p.items.map(i => `<tr>
                        <td>${escapeHtml(i.item)}</td><td>${escapeHtml(i.unit)}</td>
                        <td class="n">${Number(i.scope).toLocaleString("en-IN")}</td>
                        <td class="n">${Number(i.completed).toLocaleString("en-IN")}</td>
                        <td class="n">${i.progress} %</td><td>${escapeHtml(i.tdc || "-")}</td></tr>`).join("")}
              </tbody>
            </table>`).join("");

        win.document.write(`<!doctype html><html><head><meta charset="utf-8">
<title>ER PMIS Report - ${todayStamp()}</title>
<style>
  @page { size: A4; margin: 14mm; }
  body { font-family: "Segoe UI", Roboto, Arial, sans-serif; color: #0f2a5c; margin: 0; padding: 24px; }
  .head { display: flex; align-items: center; gap: 16px; border-bottom: 3px solid #d71920; padding-bottom: 12px; }
  .head img { width: 64px; height: 64px; }
  .head .hi { font-size: 22px; font-weight: 700; color: #d71920; line-height: 1.1; }
  .head .en { font-size: 14px; font-weight: 700; color: #d71920; }
  .head .t { margin-left: auto; text-align: right; }
  .head .t b { display: block; font-size: 18px; }
  .head .t span { font-size: 12px; color: #3b4a63; }
  h2 { font-size: 18px; margin: 20px 0 10px; }
  h3 { font-size: 15px; margin: 22px 0 2px; color: #1a4fa0; }
  .meta { font-size: 12px; color: #3b4a63; margin: 0 0 8px; }
  .stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; }
  .stat { border: 1px solid #cfd8e3; border-radius: 8px; padding: 10px 12px; }
  .stat small { display: block; font-size: 10px; letter-spacing: .12em; font-weight: 700; color: #3b4a63; }
  .stat b { font-size: 22px; }
  table { width: 100%; border-collapse: collapse; font-size: 12px; }
  th { background: #0f2a5c; color: #fff; text-align: left; padding: 7px 8px; }
  td { padding: 6px 8px; border-bottom: 1px solid #e2e8f0; }
  tr:nth-child(even) td { background: #f8fafc; }
  .n { text-align: right; }
  .empty { text-align: center; color: #94a3b8; }
  .foot { margin-top: 24px; font-size: 10px; color: #94a3b8; text-align: center; }
  th, tr:nth-child(even) td { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
</style></head><body>
  <div class="head">
    <img src="${logoUrl}" alt="">
    <div><div class="hi">पूर्व रेलवे</div><div class="en">EASTERN RAILWAY</div></div>
    <div class="t"><b>ER PMIS – Project Status Report</b>
      <span>Godda – Mahagama New BG Line Project &nbsp;|&nbsp; ${escapeHtml(generated)}</span></div>
  </div>
  <h2>Summary</h2>
  <div class="stats">
    <div class="stat"><small>TOTAL PROJECTS</small><b>${globalStats.total}</b></div>
    <div class="stat"><small>TOTAL LENGTH</small><b>${globalStats.totalLength}</b> km</div>
    <div class="stat"><small>COMMISSIONED</small><b>${globalStats.commissioned}</b> km</div>
    <div class="stat"><small>IN PROGRESS</small><b>${globalStats.inProgress}</b> km</div>
  </div>
  <h2>Status of Major Items</h2>
  ${projectSections || '<p class="meta">No projects to show.</p>'}
  <div class="foot">Generated from ER PMIS &middot; pmis-clfprojects-er.org</div>
  <script>window.onload = function () { setTimeout(function () { window.print(); }, 300); };<\/script>
</body></html>`);
        win.document.close();
    };

    const loading = usersLoading || dataLoading;

    if (loading) {
        return <div className={styles.chart}>Loading dashboard...</div>;
    }

    const myRow = usersByType.find(
        u => String(pick(u, "userId", "user_id")) === String(loginUser.userId)
    );
    const isTeamLead = isPmsUser(myRow || loginUser);

    if (isTeamLead) {
        const myContracts = userProjectsMap[pick(myRow, "userId", "user_id") ?? loginUser.userId] || [];

        return (
            <div className={styles.db}>
                <div className={styles.topbar}>
                    <div>
                        <div className={styles.topbarSub}>EASTERN RAILWAY — PMIS</div>
                        <div className={styles.topbarTitle}>My Contracts</div>
                    </div>
                </div>

                <div
                    className={styles.projectCards}
                    style={{ display: "flex", flexWrap: "wrap", gap: 12, padding: 24 }}
                >
                    {myContracts.length === 0 && (
                        <div className={styles.emptyCell}>No contracts assigned</div>
                    )}
                    {myContracts.map((p, idx) => (
                        <div
                            key={`${p.project_id}-${idx}`}
                            className={styles.projectCard}
                            style={{
                                background: "#f1f5f9",
                                color: "#111827",
                                border: "1px solid #e2e8f0",
                                borderRadius: 8,
                                padding: "10px 14px",
                                cursor: "pointer",
                                fontSize: 14,
                                fontWeight: 600
                            }}
                            onClick={() => {
                                sessionStorage.setItem("projectName", p.project_name);
                                navigate(`/Works?project_id=${resolveRealProjectId(p)}`);
                            }}
                        >
                            {p.project_name}
                            <div className={styles.projCardSub}>
                                {p.project_type_name || "Type N/A"}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        );
    }

    return (

        <div className={styles.db}>

            {/* ------------ TOP BAR ------------ */}
            <div className={styles.topbar}>
                <div className={styles.topbarRow}>
                    <div>
                        <div className={styles.topbarSub}>
                            EASTERN RAILWAY – <span className={styles.topbarSubTag}>PMIS</span>
                        </div>
                        <div className={styles.topbarTitle}>Project Management Dashboard</div>
                    </div>

                    <div className={styles.topbarRight}>
                        <select
                            className={styles.projectSelect}
                            value={projectFilter}
                            onChange={e => setProjectFilter(e.target.value)}
                            aria-label="Select project"
                        >
                            {projects.length !== 1 && <option value="">All Projects</option>}
                            {projects.map(p => {
                                const pid = pick(p, "project_id", "projectId");
                                return (
                                    <option key={pid} value={pid}>
                                        {pick(p, "project_name", "projectName")}
                                    </option>
                                );
                            })}
                        </select>

                        <span className={styles.liveBadge}>
                            <span className={styles.liveBadgeDot} aria-hidden="true" /> Live
                        </span>

                        <button type="button" className={styles.btnGhost} onClick={handleExport}>
                            <i className="ti ti-download" aria-hidden="true" /> Export
                        </button>

                        <button type="button" className={styles.btnPrimary} onClick={handleGenerateReport}>
                            <i className="ti ti-file-description" aria-hidden="true" /> Generate Report
                        </button>
                    </div>
                </div>

                {showTypeRow && (
                    <div className={styles.typeRow}>
                        <span className={styles.typeLabel}>Project Type :</span>
                        {availablePills.map(pill => (
                            <button
                                key={pill.key}
                                type="button"
                                className={`${styles.typePill} ${typeFilter === pill.key ? styles.typePillActive : ""}`}
                                onClick={() => setTypeFilter(pill.key)}
                            >
                                {pill.label}
                            </button>
                        ))}
                    </div>
                )}
            </div>

            {/* ------------ STAT CARDS ------------ */}
            <div className={styles.statsRow}>
                <div className={styles.statCard}>
                    <div className={`${styles.statIcon} ${styles.statIconRed}`}>
                        <img src={projectIcon} alt="" width="48" />
                    </div>
                    <div className={styles.statText}>
                        <div className={styles.statLabel}>TOTAL<br />PROJECTS</div>
                        <div className={styles.statValue}>
                            {globalStats.total}{" "}
                            <span className={styles.statUnit}>
                                {globalStats.total === 1 ? "project" : "projects"}
                            </span>
                        </div>
                    </div>
                </div>

                <div className={styles.statCard}>
                    <div className={`${styles.statIcon} ${styles.statIconRed}`}>
                        <img src={lengthIcon} alt="" width="48" />
                    </div>
                    <div className={styles.statText}>
                        <div className={styles.statLabel}>TOTAL<br />LENGTH</div>
                        <div className={styles.statValue}>{globalStats.totalLength}</div>
                        <div className={styles.statUnit}>km</div>
                    </div>
                </div>

                <div className={styles.statCard}>
                    <div className={`${styles.statIcon} ${styles.statIconGreen}`}>
                        <img src={commissionedIcon} alt="" width="48" />
                    </div>
                    <div className={styles.statText}>
                        <div className={styles.statLabel}>COMMISSIONED</div>
                        <div className={styles.statValue}>{globalStats.commissioned}</div>
                        <div className={styles.statUnit}>km</div>
                    </div>
                </div>

                <div className={styles.statCard}>
                    <div className={`${styles.statIcon} ${styles.statIconBlue}`}>
                        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#1a5fc4"
                            strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <circle cx="12" cy="7" r="3" />
                            <circle cx="5" cy="9" r="2.2" />
                            <circle cx="19" cy="9" r="2.2" />
                            <path d="M6.5 20v-1.5a5.5 5.5 0 0 1 11 0V20" />
                            <path d="M1.8 19v-.8A3.4 3.4 0 0 1 6 15" />
                            <path d="M22.2 19v-.8A3.4 3.4 0 0 0 18 15" />
                        </svg>
                    </div>
                    <div className={styles.statText}>
                        <div className={styles.statLabel}>IN PROGRESS</div>
                        <div className={styles.statValue}>{globalStats.inProgress}</div>
                        <div className={styles.statUnit}>km</div>
                    </div>
                </div>
            </div>

        </div>
    );
}
















































































































































































































































































































































































































































































































































































































































































































































































































































































































































































































































































































































































































































































































































































































































































































































































































































































































































































































































































































































