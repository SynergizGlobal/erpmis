import React, { useEffect, useMemo, useState } from "react";
import styles from "./Home.module.css";
import { API_BASE_URL } from "../../config";
import { useNavigate } from "react-router-dom";
import { useLocation } from "react-router-dom";

export default function Home() {
  const navigate = useNavigate();
  const location = useLocation();

  const [projects, setProjects] = useState([]);
  const [projectTypes, setProjectTypes] = useState([]);
  const [selectedType, setSelectedType] = useState(null);
  const [selectedProject, setSelectedProject] = useState(null);
  const [projectListByType, setProjectListByType] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);

    Promise.all([
      fetch(`${API_BASE_URL}/projects/api/projectTypes`).then(res => res.json()),
      fetch(`${API_BASE_URL}/projects/api/getProjectList`).then(res => res.json()),
      fetch(`${API_BASE_URL}/projects/api/getProjectListByType`).then(res => res.json())
    ])
    .then(([types, projects, byType]) => {
      setProjectTypes(Array.isArray(types) ? types : []);
      setProjects(Array.isArray(projects) ? projects : []);
      setProjectListByType(Array.isArray(byType) ? byType : []);
    })
    .finally(() => setLoading(false));

  }, []);
  
  

  /* ================= FILTER PROJECTS ================= */

  const filteredProjects = useMemo(() => {
    if (!selectedType) return [];

    return projects.filter(
      p => String(p.project_type_id) === String(selectedType.id)
    );
  }, [projects, selectedType]);

  const showProjectsByType = (typeId, typeName) => {
    setSelectedType({
      id: typeId,
      name: typeName
    });
    setSelectedProject(null);
  };
  
  const columns = [
    { header: "Item", key: "item" },
	{ header: "Unit", key: "unit" },
    { header: "Scope", key: "scope" },
    { header: "Completed", key: "completed" },
    { header: "Progress %", key: "financial_progress" },
    { header: "TDC", key: "revised_target_date" }
  ]
  
  
  const projectCountMap = useMemo(() => {
    const map = {};

    projects.forEach(p => {
      const typeId = p.project_type_id_fk; 
      if (typeId) {
        map[typeId] = (map[typeId] || 0) + 1;
      }
    });

    return map;
  }, [projects]);


  /* ================= STATS ================= */

  const stats = useMemo(() => {
    const list = selectedProject ? [selectedProject] : filteredProjects;

    const sum = key =>
      list.reduce((a, p) => a + Number(p[key] || 0), 0);

    return {
      totalProjects: list.length,
      totalLength: sum("proposed_length"),
      commissionedLength: sum("commissioned_length"),
      totalEarthwork: sum("total_earthwork"),
      completedTrack: sum("completed_track"),
      majorBridges: `${sum("completed_major_bridges")}/${sum("total_major_bridges")}`,
      minorBridges: `${sum("completed_minor_bridges")}/${sum("total_minor_bridges")}`,
      rob: `${sum("completed_rob")}/${sum("total_rob")}`,
      rub: `${sum("completed_rub")}/${sum("total_rub")}`
    };
  }, [filteredProjects, selectedProject]);

  /* ================= ROW DATA ================= */

  const rowsData = useMemo(() => {
    if (!selectedType) return [];

    let list = (projectListByType || []).filter(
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
          revised_target_date: p.revised_target_date || ""
        };
      }

      grouped[key].scope += parseFloat(p.scope) || 0;
      grouped[key].completed += parseFloat(p.completed) || 0;

      if (p.revised_target_date) {
        grouped[key].revised_target_date = p.revised_target_date;
      }
    });

    return Object.values(grouped).map(row => ({
      ...row,
      financial_progress:
        row.scope > 0
          ? ((row.completed / row.scope) * 100).toFixed(2)
          : "0.00"
    }));

  }, [projectListByType, selectedType, selectedProject]);

  /* ================= UI ================= */

  return (
  <div className={styles.homeContainer}>
    <div className={styles.home}>

      {/* ================= HOME ================= */}

      {!selectedType && (
        <>
          <div className={styles.stats}>

            <div className={styles.homeTitle}>

                <div style={{
                fontSize:12,
                letterSpacing:".16em",
                color:"#64748B",
                marginBottom:10,
                fontWeight:700
                }}>
                OFFICIAL COMMAND CENTER
                </div>

                <h1 style={{
                margin:"0 0 10px",
                fontSize:42,
                color:"#111827"
                }}>
                Project Management Dashboard
                </h1>

                <div style={{
                fontSize:15,
                color:"#64748B"
                }}>
                Integrated Railway Project Tracking & Executive Management System
                </div>

                </div>

          <div className={styles.homeStatsCardsSection}>

            <div className={styles.homeStatsCard}>
              <p>Projects</p>
              <h3>{projects.length}</h3>
            </div>
            <div className={styles.homeStatsCard}>
              <p>Length</p>
              <h3>
                {projects
                  .reduce((a, p) => a + Number(p.length || 0), 0)
                  .toFixed(2)}
                <span> km</span>
              </h3>
            </div>

            <div className={styles.homeStatsCard}>
              <p>Commissioned Length</p>
              <h3>
                {projects.reduce((a, p) => a + Number(p.commissioned_length || 0), 0).toFixed(2)}
                <span> km</span>
              </h3>
            </div>

            </div>

          </div>

          {/* DASHBOARD GRID */}

          <div className={styles.dashboardGrid}>

            {/* PROJECT STATUS TABLE */}

            <div className={styles.dashboardGridBox}>

              <div className={styles.dashboardGridHeader}>

                <h2>
                  Project Status Overview
                </h2>

                <button className={`btn btn-primary ${styles.generateReportBtn}`}>
                  Generate Report
                </button>

              </div>

              <table className={styles.homeTable}>
                <thead>
                  <tr>
                    <th>Project</th>
                    <th>Zone</th>
                    <th>Progress</th>
                    <th>Status</th>
                   </tr>
                </thead>
                <tbody>
                  {
                    [
                    ["Doubling Work","Bangalore","84%","ACTIVE"],
                    ["Gauge Conversion","Hubli","68%","ONGOING"],
                    ["New Line","Mysore","91%","APPROVED"],
                    ["Station Redevelopment","Tumkur","44%","PENDING"],
                    ["Bridge Package","Yelahanka","73%","ACTIVE"]
                    ]

                    .map((row,index)=>(
                      <tr key={index}>
                        <td>{row[0]}</td>
                        <td>{row[1]}</td>
                        <td>{row[2]}</td>
                        <td>
                          <span style={{
                          padding:"7px 12px",
                          fontSize:12,
                          fontWeight:800,
                          background:
                          row[3]==="ACTIVE"
                          ?"#DCFCE7"
                          :
                          row[3]==="ONGOING"
                          ?"#FEF3C7"
                          :
                          row[3]==="APPROVED"
                          ?"#DBEAFE"
                          :"#FEE2E2",

                          color:
                          row[3]==="ACTIVE"
                          ?"#166534"
                          :
                          row[3]==="ONGOING"
                          ?"#92400E"
                          :
                          row[3]==="APPROVED"
                          ?"#1D4ED8"
                          :"#991B1B"
                          }}>
                          {row[3]}
                          </span>
                        </td>
                      </tr>
                    ))
                  }
                </tbody>
              </table>
            </div>

            {/* RIGHT PANEL */}

          <div className={styles.dashboardGridRight}>

            {/* APPROVALS */}

            <div className={styles.dashboardGridRightApprovals}>
              <div className={styles.dashboardGridRightHeader}>
                <h3>Pending Approvals</h3>
              </div>
              <div className={styles.dashboardGridRightBox}>
                {
                  [
                  "Land Acquisition Approval",
                  "Drawing Verification",
                  "RFI Closure Review",
                  "Package Clearance"
                  ]
                  .map(item=>(
                    <div 
                      className={styles.dashboardGridRightBoxInner}
                      key={item}
                    >

                        <div className={styles.dashboardGridRightBoxItem}>
                          {item}
                        </div>
                        <button className="btn btn-primary">
                          Review
                        </button>

                    </div>
                  ))
                }
              </div>
            </div>

            {/* ACTIVITY FEED */}

            <div className={styles.dashboardGridRightBoxActivity}>

              <div className={styles.dashboardGridRightBoxActivityInner}>
                <h3>Activity Feed</h3>
              </div>

              <div  className={styles.dashboardGridRightBoxActivityItem}>
                {
                  [
                  "RFI-204 approved by HQ.",
                  "Bridge progress updated.",
                  "Land package uploaded.",
                  "Executive report generated."
                  ]

                  .map(item=>(

                    <div
                      className={styles.dashboardGridRightBoxActivityItem}
                      key={item}
                    >
                    • {item}
                    </div>
                  ))
                }
              </div>
            </div>
          </div>
        </div>

		  <div className={styles.buttons}>
		    {projectTypes.map(t => {
		      const count = projectCountMap[t.project_type_id] || 0;

		      return (
		        <button
		          key={t.project_type_id}
		          onClick={() =>
		            showProjectsByType(
		              t.project_type_id,
		              t.project_type_name
		            )
		          }
		        >
		          {t.project_type_name} ({count})
		        </button>
		      );
		    })}
		  </div>
        </>
      )}

      {/* ================= PROJECT TYPE VIEW ================= */}

      {selectedType && (
        <>
          <div className={styles.topHeadingInner}>

            <button
              className={styles.homeBackBtn}
              onClick={() => {
                setSelectedType(null);
                setSelectedProject(null);
              }}
            >
              Back
            </button>

			<h2 className={styles.centerInnerHeading}>
			  {selectedProject ? (
			    <>
			      Status of Major Items in{" "}
			      <span className="tb-color-part">
			        {selectedProject.project_name}
			      </span>
			    </>
			  ) : (
			    <>
			      Overall Status of Major Items in{" "}
			      <span className="tb-color-part">
			        {selectedType?.name}
			      </span>{" "}
			      Projects
			    </>
			  )}
			</h2>

            <div>&nbsp;</div>
          </div>

          <div className={styles.projectSection}>

            {/* LEFT SIDE */}

            <div className={styles.projectCards}>
              {[...new Map(
                projects
                  .filter(
                    p => String(p.project_type_id_fk) === String(selectedType.id)
                  )
                  .map(p => [p.project_id, p])
              ).values()]
                .map((p) => (
                  <div
                    key={p.project_id}
                    className={`${styles.projectCard} ${
                      selectedProject?.project_id === p.project_id
                        ? styles.active
                        : ""
                    }`}
					  onClick={() => {
					    const isSame = selectedProject?.project_id === p.project_id;

					    setSelectedProject(isSame ? null : p);

					    if (!isSame) {
					      sessionStorage.setItem("projectName", p.project_name);
					    }
					  }}
					>
                    {p.project_name}
                  </div>
                ))}
            </div>

            {/* RIGHT SIDE */}

            <div className={styles.statsBox}>

			<table className={styles.projectInnerTable}>
			<thead>
			  <tr>
			    {columns.map((col, i) => (
			      <th key={i}>{col.header}</th>
			    ))}
			  </tr>
			</thead>

			<tbody>
			  {rowsData.length > 0 ? (
			    rowsData.map((row, index) => (
			      <tr key={index}>
			        <td>{row.item}</td>
					<td>{row.unit}</td>
			        <td>
			          {Number(row.scope).toLocaleString("en-IN")}
			        </td>

			        <td>
			          {Number(row.completed).toLocaleString("en-IN")}
			        </td>

			        <td>{row.financial_progress} %</td>

			        <td>{row.revised_target_date || "-"}</td>
			      </tr>
			    ))
			  ) : (
			    <tr>
			      <td colSpan="5" style={{ textAlign: "center" }}>
			        No Data
			      </td>
			    </tr>
			  )}
			</tbody>
			</table>

              {selectedProject && (
                <div className={styles.viewDashboard}>
                  <button
                    onClick={() =>
                      navigate(
                        `/Works?project_id=${selectedProject.project_id}`
                      )
                    }
                  >
                    View Dashboard
                  </button>
                </div>
              )}

            </div>
          </div>
        </>
      )}
    </div>
  </div>
  );
}