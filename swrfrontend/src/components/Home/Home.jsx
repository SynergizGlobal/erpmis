import React, { useEffect, useMemo, useState } from "react";
import styles from "./Home.module.css";
import { API_BASE_URL } from "../../config";
import { useNavigate } from "react-router-dom";

export default function Home() {
  const navigate = useNavigate();

  const [projects, setProjects] = useState([]);
  const [projectTypes, setProjectTypes] = useState([]);
  const [selectedType, setSelectedType] = useState(null);
  const [selectedProject, setSelectedProject] = useState(null);
  const [projectListByType, setProjectListByType] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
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
      .finally(() => setLoading(false));
  }, []);

  /* ─── derived data ─── */

  const projectCountMap = useMemo(() => {
    const map = {};
    projects.forEach(p => {
      const id = p.project_type_id_fk;
      if (id) map[id] = (map[id] || 0) + 1;
    });
    return map;
  }, [projects]);

  const filteredProjects = useMemo(() => {
    if (!selectedType) return [];
    return projects.filter(
      p => String(p.project_type_id_fk) === String(selectedType.id)
    );
  }, [projects, selectedType]);

  const columns = [
    { header: "Item", key: "item" },
    { header: "Unit", key: "unit" },
    { header: "Scope", key: "scope" },
    { header: "Completed", key: "completed" },
    { header: "Progress %", key: "financial_progress" },
    { header: "TDC", key: "revised_target_date" },
  ];

  const rowsData = useMemo(() => {
    if (!selectedType) return [];
    let list = projectListByType.filter(
      p => String(p.project_type_id) === String(selectedType.id)
    );
    if (selectedProject) {
      list = list.filter(p => p.project_id === selectedProject.project_id);
    }
    const grouped = {};
    list.forEach(p => {
      const key = p.structure_type || "Others";
      if (!grouped[key]) {
        grouped[key] = {
          item: key,
          scope: 0,
          completed: 0,
          unit: p.unit || "",
          revised_target_date: p.revised_target_date || "",
        };
      }
      grouped[key].scope += parseFloat(p.scope) || 0;
      grouped[key].completed += parseFloat(p.completed) || 0;
      if (p.revised_target_date) grouped[key].revised_target_date = p.revised_target_date;
    });
    return Object.values(grouped).map(row => ({
      ...row,
      financial_progress:
        row.scope > 0 ? ((row.completed / row.scope) * 100).toFixed(2) : "0.00",
    }));
  }, [projectListByType, selectedType, selectedProject]);

  const globalStats = useMemo(() => ({
    total: projects.length,
    totalLength: projects.reduce((a, p) => a + Number(p.length || 0), 0).toFixed(2),
    commissioned: projects.reduce((a, p) => a + Number(p.commissioned_length || 0), 0).toFixed(2),
  }), [projects]);

  /* ─── helpers ─── */

  const progressColor = pct => {
    const n = parseFloat(pct);
    if (n >= 80) return "#3B6D11";
    if (n >= 50) return "#185FA5";
    return "#A32D2D";
  };

  const statusClass = s => {
    switch (s) {
      case "ACTIVE":   return styles.sActive;
      case "ONGOING":  return styles.sOngoing;
      case "APPROVED": return styles.sApproved;
      default:         return styles.sPending;
    }
  };

  /* ─── static demo data (replace with real API fields) ─── */
  const demoProjects = [
    ["Doubling Work",          "Bangalore", "84", "ACTIVE"],
    ["Gauge Conversion",       "Hubli",     "68", "ONGOING"],
    ["New Line",               "Mysore",    "91", "APPROVED"],
    ["Station Redevelopment",  "Tumkur",    "44", "PENDING"],
    ["Bridge Package",         "Yelahanka", "73", "ACTIVE"],
  ];

  const demoApprovals = [
    { icon: "ti-map",         label: "Land Acquisition Approval" },
    { icon: "ti-pencil-bolt", label: "Drawing Verification" },
    { icon: "ti-file-check",  label: "RFI Closure Review" },
    { icon: "ti-package",     label: "Package Clearance" },
  ];

  const demoActivity = [
    { color: "#185FA5", text: "RFI-204 approved by HQ",          time: "2 hours ago" },
    { color: "#3B6D11", text: "Bridge progress updated to 73%",   time: "4 hours ago" },
    { color: "#BA7517", text: "Land package uploaded",            time: "Yesterday" },
    { color: "#533AB7", text: "Executive report generated",        time: "Yesterday" },
  ];

  /* ─── type icon map ─── */
  const typeIcon = name => {
    const n = (name || "").toLowerCase();
    if (n.includes("doubling"))     return "ti-arrows-left-right";
    if (n.includes("new line"))     return "ti-road";
    if (n.includes("gauge"))        return "ti-switch-horizontal";
    if (n.includes("electr"))       return "ti-bolt";
    if (n.includes("station"))      return "ti-building";
    if (n.includes("bridge"))       return "ti-arch";
    return "ti-train";
  };

  /* ══════════════════════════════════════════
     RENDER — HOME VIEW
  ══════════════════════════════════════════ */
  if (!selectedType) {
    return (
      <div className={styles.db}>

        {/* ── top bar ── */}
        <div className={styles.topbar}>
          <div>
            <div className={styles.topbarSub}>SOUTH WESTERN RAILWAY — PMIS</div>
            <div className={styles.topbarTitle}>Project Management Dashboard</div>
          </div>
          <div className={styles.topbarRight}>
            <span className={`${styles.badge} ${styles.badgeGreen}`}>
              <i className="ti ti-wifi" aria-hidden="true" /> Live
            </span>
            <button className={styles.btnGhost}>
              <i className="ti ti-download" aria-hidden="true" /> Export
            </button>
            <button className={styles.btnPrimary}>
              <i className="ti ti-file-description" aria-hidden="true" /> Generate Report
            </button>
          </div>
        </div>

        {/* ── stat cards ── */}
        <div className={styles.statsRow}>
          <div className={styles.statCard}>
            <div className={styles.statAccent} style={{ background: "#1E3A5F" }} />
            <div className={styles.statLabel}>
              <i className="ti ti-briefcase" aria-hidden="true" /> TOTAL PROJECTS
            </div>
            <div className={styles.statValue}>
              {loading ? "—" : globalStats.total}{" "}
              <span className={styles.statUnit}>projects</span>
            </div>
          </div>

          <div className={styles.statCard}>
            <div className={styles.statAccent} style={{ background: "#EC1F24" }} />
            <div className={styles.statLabel}>
              <i className="ti ti-ruler" aria-hidden="true" /> TOTAL LENGTH
            </div>
            <div className={styles.statValue}>
              {loading ? "—" : globalStats.totalLength}{" "}
              <span className={styles.statUnit}>km</span>
            </div>
          </div>

          <div className={styles.statCard}>
            <div className={styles.statAccent} style={{ background: "#3B6D11" }} />
            <div className={styles.statLabel}>
              <i className="ti ti-check-circle" aria-hidden="true" /> COMMISSIONED
            </div>
            <div className={styles.statValue}>
              {loading ? "—" : globalStats.commissioned}{" "}
              <span className={styles.statUnit}>km</span>
            </div>
          </div>

          <div className={styles.statCard}>
            <div className={styles.statAccent} style={{ background: "#BA7517" }} />
            <div className={styles.statLabel}>
              <i className="ti ti-alert-triangle" aria-hidden="true" /> PENDING APPROVALS
            </div>
            <div className={styles.statValue}>
              {demoApprovals.length}{" "}
              <span className={styles.statUnit}>items</span>
            </div>
          </div>
        </div>

        {/* ── main grid ── */}
        <div className={styles.mainGrid}>

          {/* project status table */}
          <div className={styles.panel}>
            <div className={styles.panelHeader}>
              <div className={styles.panelTitle}>
                <i className="ti ti-table" aria-hidden="true" /> Project status overview
              </div>
              <button className={styles.btnGhost} style={{ fontSize: 12 }}>
                <i className="ti ti-filter" aria-hidden="true" /> Filter
              </button>
            </div>
            <table className={styles.htable}>
              <thead>
                <tr>
                  <th>Project</th>
                  <th>Zone</th>
                  <th>Progress</th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {demoProjects.map(([name, zone, pct, status], i) => (
                  <tr key={i}>
                    <td className={styles.tdBold}>{name}</td>
                    <td className={styles.tdMuted}>{zone}</td>
                    <td>
                      <div className={styles.progWrap}>
                        <div className={styles.progBar}>
                          <div
                            className={styles.progFill}
                            style={{
                              width: `${pct}%`,
                              background: progressColor(pct),
                            }}
                          />
                        </div>
                        <span style={{ fontSize: 12, color: progressColor(pct), fontWeight: 500 }}>
                          {pct}%
                        </span>
                      </div>
                    </td>
                    <td>
                      <span className={`${styles.statusPill} ${statusClass(status)}`}>
                        {status}
                      </span>
                    </td>
                    <td>
                      <button className={styles.btnReview}>View</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* right panels */}
          <div className={styles.rightPanels}>

            {/* approvals */}
            <div className={styles.panel}>
              <div className={styles.panelHeader}>
                <div className={styles.panelTitle}>
                  <i className="ti ti-clock-exclamation" aria-hidden="true" /> Pending approvals
                </div>
                <span className={`${styles.badge} ${styles.badgeBlue}`}>
                  {demoApprovals.length} new
                </span>
              </div>
              <div className={styles.panelBody}>
                {demoApprovals.map(a => (
                  <div key={a.label} className={styles.approvalItem}>
                    <div className={styles.approvalName}>
                      <i className={`ti ${a.icon}`} aria-hidden="true" />
                      {a.label}
                    </div>
                    <button className={styles.btnReview}>Review</button>
                  </div>
                ))}
              </div>
            </div>

            {/* activity */}
            <div className={styles.panel}>
              <div className={styles.panelHeader}>
                <div className={styles.panelTitle}>
                  <i className="ti ti-activity" aria-hidden="true" /> Activity feed
                </div>
              </div>
              <div className={styles.panelBody}>
                {demoActivity.map((a, i) => (
                  <div key={i} className={styles.activityItem}>
                    <div className={styles.activityDot} style={{ background: a.color }} />
                    <div>
                      <div className={styles.activityText}>{a.text}</div>
                      <div className={styles.activityTime}>{a.time}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* ── project type buttons ── */}
        <div className={styles.sectionLabel}>BROWSE BY PROJECT TYPE</div>
        <div className={styles.typeGrid}>
          {loading ? (
            <p style={{ color: "var(--color-text-secondary)", fontSize: 13 }}>Loading…</p>
          ) : (
            projectTypes.map(t => (
              <div
                key={t.project_type_id}
                className={styles.typeBtn}
                onClick={() => {
                  setSelectedType({ id: t.project_type_id, name: t.project_type_name });
                  setSelectedProject(null);
                }}
              >
                <i className={`ti ${typeIcon(t.project_type_name)}`} aria-hidden="true" style={{ fontSize: 20, color: "#185FA5" }} />
                <div className={styles.typeBtnCount}>
                  {projectCountMap[t.project_type_id] || 0}
                </div>
                <div className={styles.typeBtnName}>{t.project_type_name}</div>
              </div>
            ))
          )}
        </div>
      </div>
    );
  }

  /* ══════════════════════════════════════════
     RENDER — TYPE / PROJECT DRILLDOWN VIEW
  ══════════════════════════════════════════ */
  return (
    <div className={styles.db}>

      {/* breadcrumb */}
      <div className={styles.breadcrumb}>
        <span
          className={styles.breadcrumbLink}
          onClick={() => { setSelectedType(null); setSelectedProject(null); }}
        >
          <i className="ti ti-home" aria-hidden="true" /> Dashboard
        </span>
        <i className="ti ti-chevron-right" aria-hidden="true" />
        <span>{selectedType.name}</span>
        {selectedProject && (
          <>
            <i className="ti ti-chevron-right" aria-hidden="true" />
            <span>{selectedProject.project_name}</span>
          </>
        )}
      </div>

      {/* top bar */}
      <div className={styles.topbar}>
        <div>
          <div className={styles.topbarSub}>PROJECT TYPE</div>
          <div className={styles.topbarTitle}>{selectedType.name} Projects</div>
        </div>
        <div className={styles.topbarRight}>
          <button
            className={styles.btnGhost}
            onClick={() => { setSelectedType(null); setSelectedProject(null); }}
          >
            <i className="ti ti-arrow-left" aria-hidden="true" /> Back
          </button>
          <button className={styles.btnPrimary}>
            <i className="ti ti-download" aria-hidden="true" /> Export
          </button>
        </div>
      </div>

      {/* mini stats */}
      <div className={styles.statsRowThree}>
        <div className={styles.statCard}>
          <div className={styles.statAccent} style={{ background: "#1E3A5F" }} />
          <div className={styles.statLabel}>PROJECTS IN TYPE</div>
          <div className={styles.statValue}>{filteredProjects.length}</div>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statAccent} style={{ background: "#EC1F24" }} />
          <div className={styles.statLabel}>SELECTED PROJECT</div>
          <div className={styles.statValue} style={{ fontSize: 16 }}>
            {selectedProject ? selectedProject.project_name : "All"}
          </div>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statAccent} style={{ background: "#3B6D11" }} />
          <div className={styles.statLabel}>ITEMS TRACKED</div>
          <div className={styles.statValue}>{rowsData.length}</div>
        </div>
      </div>

      {/* inner layout */}
      <div className={styles.innerLayout}>

        {/* left — project list */}
        <div>
          <div className={styles.sectionLabel}>SELECT PROJECT</div>
          <div className={styles.projList}>
            {[...new Map(
              filteredProjects.map(p => [p.project_id, p])
            ).values()].map(p => (
              <div
                key={p.project_id}
                className={`${styles.projCard} ${selectedProject?.project_id === p.project_id ? styles.projCardActive : ""}`}
                onClick={() => {
                  const isSame = selectedProject?.project_id === p.project_id;
                  setSelectedProject(isSame ? null : p);
                  if (!isSame) sessionStorage.setItem("projectName", p.project_name);
                }}
              >
                <div>{p.project_name}</div>
                <div className={styles.projCardSub}>{p.division || selectedType.name}</div>
              </div>
            ))}
          </div>
        </div>

        {/* right — items table */}
        <div className={styles.panel} style={{ overflow: "hidden" }}>
          <div className={styles.panelHeader}>
            <div className={styles.panelTitle}>
              <i className="ti ti-list-details" aria-hidden="true" />
              {selectedProject
                ? `Major items — ${selectedProject.project_name}`
                : `Overall status — ${selectedType.name}`}
            </div>
          </div>

          <table className={styles.innerTable}>
            <thead>
              <tr>
                {columns.map((c, i) => <th key={i}>{c.header}</th>)}
              </tr>
            </thead>
            <tbody>
              {rowsData.length > 0 ? (
                rowsData.map((row, i) => {
                  const pct = parseFloat(row.financial_progress);
                  const color = progressColor(pct);
                  return (
                    <tr key={i}>
                      <td className={styles.tdBold} style={{ textAlign: "left" }}>{row.item}</td>
                      <td>{row.unit}</td>
                      <td>{Number(row.scope).toLocaleString("en-IN")}</td>
                      <td>{Number(row.completed).toLocaleString("en-IN")}</td>
                      <td>
                        <div className={styles.miniProg}>
                          <div className={styles.miniBar}>
                            <div
                              className={styles.miniFill}
                              style={{ width: `${Math.min(pct, 100)}%`, background: color }}
                            />
                          </div>
                          <span style={{ fontSize: 12, color, fontWeight: 500, minWidth: 40 }}>
                            {pct}%
                          </span>
                        </div>
                      </td>
                      <td className={styles.tdMuted}>{row.revised_target_date || "—"}</td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={6} className={styles.emptyCell}>
                    {selectedProject ? "No data for this project" : "Select a project type item"}
                  </td>
                </tr>
              )}
            </tbody>
          </table>

          {selectedProject && (
            <div className={styles.viewDash}>
              <button
                className={styles.btnDash}
                onClick={() => navigate(`/Works?project_id=${selectedProject.project_id}`)}
              >
                <i className="ti ti-layout-dashboard" aria-hidden="true" /> View full dashboard
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
