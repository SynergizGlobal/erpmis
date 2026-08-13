import React, { useEffect, useMemo, useState } from "react";
import Xarrow, { Xwrapper } from "react-xarrows";
import { useNavigate } from "react-router-dom";
import styles from "./Home.module.css";
import { API_BASE_URL } from "../../config";

import projectIcon from "../../assets/images/icons/briefcase.png";
import lengthIcon from "../../assets/images/icons/ruler.png";
import commissionedIcon from "../../assets/images/icons/badge.png";


export default function Home() {

    const navigate = useNavigate();

    const [usersByType, setUsersByType] = useState([]);
    const [usersLoading, setUsersLoading] = useState(true);
    const [dataLoading, setDataLoading] = useState(true);

    const loginUser = JSON.parse(localStorage.getItem("user")) || {};
    const userType = (localStorage.getItem("userTypeFk") || "").toUpperCase();

    const isCAO = userType === "CAO";
    const isHOD = userType === "HOD";
    const isDYHOD = userType === "DYHOD";

    const [projects, setProjects] = useState([]);
    const [projectTypes, setProjectTypes] = useState([]);
    const [selectedType, setSelectedType] = useState(null);
    const [selectedProject, setSelectedProject] = useState(null);
    const [projectListByType, setProjectListByType] = useState([]);

    const [drilldownNode, setDrilldownNode] = useState(null);

	useEffect(() => {
	    fetch(`${API_BASE_URL}/projects/api/usersByType`, {
	        credentials: "include"
	    })
	        .then(res => res.json())
	        .then(data => {
	            console.log("USERS BY TYPE RAW:", data);
	            if (data && data.length > 0) {
	                console.log("FIRST ROW KEYS:", Object.keys(data[0]));
	            }
	            setUsersByType(Array.isArray(data) ? data : []);
	        })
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
            .finally(() => setDataLoading(false));
    }, []);

    const columns = [
        { header: "Item", key: "item" },
        { header: "Unit", key: "unit" },
        { header: "Scope", key: "scope" },
        { header: "Completed", key: "completed" },
        { header: "Progress %", key: "financial_progress" },
        { header: "TDC", key: "revised_target_date" },
    ];

	// ---- Helper: pull a field off an object trying several possible key spellings ----
	const pick = (obj, ...keys) => {
	    for (const k of keys) {
	        if (obj && obj[k] !== undefined && obj[k] !== null && obj[k] !== "") {
	            return obj[k];
	        }
	    }
	    return undefined;
	};

	// The project_id coming off usersByType/userProjectsMap doesn't reliably
	// match the project_id format your Works page expects (we saw this same
	// id-mismatch earlier with the table filtering). getProjectList (the
	// `projects` state) is the reliable source for the real project_id
	// (e.g. "P01"), so resolve it from there by name first, then by id,
	// before navigating to /Works.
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

	    // Fall back to whatever we already had, even if it may be wrong,
	    // rather than silently passing nothing.
	    return wantedId;
	};

	const rowsData = useMemo(() => {
	  if (!selectedType && !selectedProject) return [];

	  // DEBUG: open the browser console and check these logs when you
	  // click a project type / project card. They tell us the real
	  // field names/values coming back from getProjectListByType, and
	  // whether the filter matched.
	  console.log("selectedType:", selectedType);
	  console.log("selectedProject:", selectedProject);
	  console.log("projectListByType sample row:", (projectListByType || [])[0]);

	  let list = projectListByType || [];

	  // IMPORTANT: when a specific project is selected, filter by project_id
	  // OR project_name. Your usersByType endpoint (which builds the left-side
	  // card list) and getProjectListByType (which builds this table) turned
	  // out to use two different id schemes for the same project — but both
	  // agree on project_name, so matching on either catches it reliably.
	  if (selectedProject) {
	    const wantedProjectId = pick(selectedProject, "project_id", "projectId");
	    const wantedProjectName = pick(selectedProject, "project_name", "projectName");

	    list = list.filter(p => {
	      const rowProjectId = pick(p, "project_id", "projectId");
	      const rowProjectName = pick(p, "project_name", "projectName");

	      const idMatch = wantedProjectId !== undefined && String(rowProjectId) === String(wantedProjectId);
	      const nameMatch = wantedProjectName !== undefined && rowProjectName === wantedProjectName;

	      return idMatch || nameMatch;
	    });

	    console.log("rowsData: matched rows by project_id/name:", list.length);
	  } else if (selectedType) {
	    // No specific project selected — aggregate across the whole type.
	    list = list.filter(p => {
	      const typeId = pick(
	        p,
	        "project_type_id",
	        "project_type_id_fk",
	        "projectTypeId",
	        "projectTypeIdFk"
	      );
	      return String(typeId) === String(selectedType.id);
	    });

	    console.log("rowsData: matched rows by project_type_id:", list.length);
	  }

	  const grouped = {};

	  list.forEach(p => {
	    const key = pick(p, "structure_type", "structureType") || "Others";

	    if (!grouped[key]) {
	      grouped[key] = {
	        item: key,
	        scope: 0,
	        completed: 0,
	        financial_progress: pick(p, "financial_progress", "financialProgress") || "",
	        unit: pick(p, "unit", "unitName") || "",
	        revised_target_date: pick(p, "revised_target_date", "revisedTargetDate") || ""
	      };
	    }

	    grouped[key].scope += parseFloat(pick(p, "scope") || 0) || 0;
	    grouped[key].completed += parseFloat(pick(p, "completed") || 0) || 0;

	    // take latest DB value
	    const fp = pick(p, "financial_progress", "financialProgress");
	    if (fp !== undefined) {
	      grouped[key].financial_progress = fp;
	    }

	    const tdc = pick(p, "revised_target_date", "revisedTargetDate");
	    if (tdc) {
	      grouped[key].revised_target_date = tdc;
	    }
	  });

	  const result = Object.values(grouped).map(row => ({
	    ...row,
	    financial_progress:
	      row.financial_progress !== "" && row.financial_progress !== undefined
	        ? row.financial_progress
	        : row.scope > 0
	          ? ((row.completed / row.scope) * 100).toFixed(2)
	          : "0.00"
	  }));

	  console.log("FINAL rowsData:", result);

	  return result;

	}, [projectListByType, selectedType, selectedProject]);

    const globalStats = useMemo(() => ({
        total: projects.length,
        totalLength: projects.reduce((a, p) => a + Number(p.length || 0), 0).toFixed(2),
        commissioned: projects.reduce((a, p) => a + Number(p.commissioned_length || 0), 0).toFixed(2),
    }), [projects]);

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

	const levels = useMemo(() => {
	    const getType = (u) =>
	        (pick(u, "userTypeFk", "user_type_fk") || "").toUpperCase();

	    return {
	        caoUsers: usersByType.filter(u => getType(u) === "CAO"),
	        hodUsers: usersByType.filter(u => getType(u) === "HOD")
	    };
	}, [usersByType]);
	
	const getDyHods = (hodUserId) => {
	    return usersByType.filter(u => {
	        const type = (pick(u, "userTypeFk", "user_type_fk") || "").toUpperCase();

	        const reportingTo = pick(u, "reporting_to_id_srfk", "reportingToIdSrfk");

	        return (
	            type === "DYHOD" &&
	            String(reportingTo).trim() === String(hodUserId).trim()
	        );
	    });
	};

	const getProjectsForUser = (userId) => {
	    return userProjectsMap[userId] || [];
	};

	// Resolve the project-type object for a given project, trying id match
	// first and falling back to name match. Shared by both the "show
	// aggregate view on open" path and the "user clicked a specific project"
	// path, so both stay in sync.
	const resolveTypeForProject = (projectDetail) => {
	    const typeId = pick(projectDetail, "project_type_id_fk", "project_type_id", "projectTypeIdFk", "projectTypeId");
	    const typeName = pick(projectDetail, "project_type_name", "projectTypeName");

	    let typeObj = projectTypes.find(
	        t => String(pick(t, "id", "project_type_id")) === String(typeId)
	    );

	    if (!typeObj && typeName) {
	        typeObj = projectTypes.find(
	            t => pick(t, "name", "project_type_name", "type_name") === typeName
	        );
	    }

	    return typeObj
	        ? {
	            id: pick(typeObj, "id", "project_type_id"),
	            name: pick(typeObj, "name", "project_type_name", "type_name")
	          }
	        : {
	            id: typeId,
	            name:
	                typeName ||
	                projectTypeNameByProjectId[pick(projectDetail, "project_id", "projectId")] ||
	                "Unknown Type"
	        };
	};

	const handleSelectDrilldownProject = (projectDetail) => {
	    setSelectedProject(projectDetail);
	    setSelectedType(resolveTypeForProject(projectDetail));
	};

    const openDrilldown = (userNode) => {
        const userProjects = getProjectsForUser(userNode.userId);
        setDrilldownNode({ title: userNode.userName, projectDetails: userProjects });
        if (userProjects.length > 0) {
            // Default view: show the aggregate/overall table for this type,
            // with no project pre-selected. The user picks a specific
            // project from the left-side cards to narrow it down.
            setSelectedProject(null);
            setSelectedType(resolveTypeForProject(userProjects[0]));
        } else {
            setSelectedProject(null);
            setSelectedType(null);
        }
    };

    const closeDrilldown = () => {
        setDrilldownNode(null);
        setSelectedProject(null);
        setSelectedType(null);
    };
	
	
	const userProjectsMap = useMemo(() => {
	    const map = {};

	    const addProject = (userId, project) => {
	        if (!map[userId]) {
	            map[userId] = [];
	        }

	        const exists = map[userId].some(
	            p =>
	                p.project_name === project.project_name &&
	                p.project_type_name === project.project_type_name
	        );

	        if (!exists) {
	            map[userId].push(project);
	        }
	    };

	    const caoUser = usersByType.find(
	        u => (pick(u, "userTypeFk", "user_type_fk") || "").toUpperCase() === "CAO"
	    );

	    const caoId = pick(caoUser, "userId", "user_id");

	    usersByType.forEach(user => {
	        const projName = pick(user, "projectName", "project_name");
	        if (!projName) return;

	        const uid = pick(user, "userId", "user_id");

			const project = {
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
			};

	        // Add to user's own list
	        addProject(uid, project);

	        // Add to CAO's list
	        if (caoId && uid !== caoId) {
	            addProject(caoId, project);
	        }
	    });

	    console.log("userProjectsMap built:", map);

	    return map;
	}, [usersByType]);



	const canClickUser = (userNode) => {
	    if (isCAO) return true;

	    // IT ADMIN role gets full access, same as CAO
	    const userRole = (pick(userNode, "userRoleNameFk", "user_role_name_fk") || "").toUpperCase();
	    if (userRole === "IT ADMIN") return true;

	    const loginUserRole = (loginUser.userRoleNameFk ?? "").toUpperCase();
	    if (loginUserRole === "IT ADMIN") return true;

	    const userId = pick(userNode, "userId", "user_id");

	    // own card is always clickable
	    if (String(userId) === String(loginUser.userId)) return true;

	    // HOD login: their own DyHODs (reporting_to = this HOD) are clickable too
	    if (isHOD) {
	        const reportingTo = pick(userNode, "reporting_to_id_srfk", "reportingToIdSrfk");
	        return String(reportingTo).trim() === String(loginUser.userId).trim();
	    }

	    return false;
	};

    const loading = usersLoading || dataLoading;

    if (loading) {
        return <div className={styles.chart}>Loading organization chart...</div>;
    }

	const renderUserCard = (userNode) => {
	    const userId = pick(userNode, "userId", "user_id");
	    const userName = pick(userNode, "userName", "user_name");
		const designation = pick(userNode, "designation");
	    const projectCount = pick(userNode, "projectCount", "project_count") ?? 0;

	    return (
			<div
			    id={userId}
			    key={userId}
			    className={`${styles.card} ${styles.tooltipWrapper} ${
			        canClickUser(userNode)
			            ? styles.clickable
			            : styles.disabled
			    }`}
	            onClick={() => {
	                if (!canClickUser(userNode)) return;
	                openDrilldown({ userId, userName });
	            }}
	        >
			<h3>{designation}</h3>

			<span>{projectCount} Projects</span>

			<div className={styles.tooltip}>
			    {renderTooltip(userId)}
			</div>
	        </div>
	    );
	};


	if (usersLoading) {
	    return <div>Loading...</div>;
	}
	const renderTooltip = (userId) => {

	    const projects = userProjectsMap[userId] || [];

	    if (projects.length === 0) {
	        return (
	            <div className={styles.tooltipBox}>
	                <div className={styles.tooltipEmpty}>
	                    No projects assigned
	                </div>
	            </div>
	        );
	    }

	    return (
	        <div className={styles.tooltipBox}>
	            <div className={styles.tooltipTitle}>
	                Projects ({projects.length})
	            </div>

	            <ul className={styles.tooltipList}>
				{projects.map(project => (
				    <li
				        key={project.project_id}
				        className={styles.tooltipItem}
				    >
				        <span className={styles.tooltipProjectName}>
				            {project.project_name}
				        </span>

				        <span className={styles.tooltipProjectType}>
				            {project.project_type_name}
				        </span>
				    </li>
				))}
	            </ul>
	        </div>
	    );
	};	

    return (

        <div className={styles.db}>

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

            <div className={styles.statsRow}>
                <div className={styles.statCard}>
                    {/* <div className={styles.statAccent} style={{ background: "#1E3A5F" }} /> */}
                    <div className={styles.statIcon}>
                        <img src={projectIcon} alt="Project" width="50"/>
                    </div>
                    <div className={styles.statText}>
                        <div className={styles.statLabel}>
                             TOTAL PROJECTS
                        </div>
                        <div className={styles.statValue}>
                            {globalStats.total}{" "}
                            <span className={styles.statUnit}>projects</span>
                        </div>
                    </div>
                </div>

                <div className={styles.statCard}>
                    {/* <div className={styles.statAccent} style={{ background: "#EC1F24" }} /> */}
                    <div className={styles.statIcon}>
                        <img src={lengthIcon} alt="Length" width="50"/>
                    </div>
                    <div className={styles.statText}>
                        <div className={styles.statLabel}>
                             TOTAL LENGTH
                        </div>
                        <div className={styles.statValue}>
                            {globalStats.totalLength}{" "}
                            <span className={styles.statUnit}>km</span>
                        </div>
                    </div>
                </div>

                <div className={styles.statCard}>
                    {/* <div className={styles.statAccent} style={{ background: "#3B6D11" }} /> */}
                    <div className={styles.statIcon}>
                        <img src={commissionedIcon} alt="Commissioned" width="50"/>
                    </div>
                    <div className={styles.statText}>
                        <div className={styles.statLabel}>
                             COMMISSIONED
                        </div>
                        <div className={styles.statValue}>
                            {globalStats.commissioned}{" "}
                            <span className={styles.statUnit}>km</span>
                        </div>
                    </div>
                </div>
            </div>

			{!drilldownNode && (

			<Xwrapper>

			<div className={styles.chart}>

    {/* ------------ CAO ------------ */}

    <div className={styles.caoRow}>
        {levels.caoUsers.map(cao => (
            <div key={pick(cao, "user_id", "userId")}>
                {renderUserCard(cao)}
            </div>
        ))}
    </div>

    {/* ------------ HOD ------------ */}

    <div className={styles.hodRow}>

        {levels.hodUsers.map(hod => {

            const hodId = pick(hod, "user_id", "userId");
            const dyHods = getDyHods(hodId);

            return (

                <div
                    key={hodId}
                    className={styles.hodColumn}
                >

                    {renderUserCard(hod)}
					<Xarrow
					    start={pick(levels.caoUsers[0], "userId", "user_id")}
					    end={hodId}
					    startAnchor="bottom"
					    endAnchor="top"
					    path="grid"
					    strokeWidth={2}
					    color="#1e4d8b"
                        headShape="circle"
                        tailShape="circle"
					/>

                    {dyHods.length > 0 && (

						<div className={styles.dyColumn}>
{dyHods.map(dy => {
    const dyId = pick(dy, "user_id", "userId");

    return (
        <React.Fragment key={dyId}>

            <Xarrow
                start={hodId}
                end={dyId}
                startAnchor="left"
                endAnchor="left"
                path="grid"
                strokeWidth={2}
                color="#1e4d8b"
                headSize={5}
                headShape="circle"
                tailShape="circle"
            />

            <div id={dyId} className={styles.dyItem}>
                {renderUserCard(dy)}
            </div>

        </React.Fragment>
    );
})}							
							
						</div>

                    )}

                </div>

            );

        })}

    </div>

	</div>

	</Xwrapper>

	)}

            {drilldownNode && (
                <div
                    className={styles.panel}
                    style={{
                        background: "#ffffff",
                        borderRadius: 10,
                        boxShadow: "0 2px 10px rgba(0,0,0,0.08)",
                        padding: "20px 24px",
                        position: "relative",
                        zIndex: 5
                    }}
                >

                    <div className={styles.breadcrumb}>
                        <span
                            className={styles.breadcrumbLink}
                            onClick={closeDrilldown}
                            style={{ cursor: "pointer" }}
                        >
                            <i className="ti ti-arrow-left" aria-hidden="true" /> Organization Chart
                        </span>
                        <span>/</span>
                        <span>{drilldownNode.title}</span>
                    </div>

                    {selectedType ? (
                        <>
                            <div
                                className={styles.topHeadingInner}
                                style={{
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "space-between",
                                    marginTop: 12,
                                    marginBottom: 16
                                }}
                            >
                                <button
                                    className={styles.homeBackBtn}
                                    style={{
                                        background: "#1e4d8b",
                                        color: "#fff",
                                        border: "none",
                                        borderRadius: 6,
                                        padding: "8px 16px",
                                        cursor: "pointer",
                                        fontWeight: 600
                                    }}
                                    onClick={() => {
                                        setSelectedType(null);
                                        setSelectedProject(null);
                                    }}
                                >
                                    Back
                                </button>

                                <h2
                                    className={styles.centerInnerHeading}
                                    style={{ margin: 0, fontSize: 22, color: "#111827", textAlign: "center", flex: 1 }}
                                >
                                    {selectedProject ? (
                                        <>
                                            Status of Major Items in{" "}
                                            <span className="tb-color-part" style={{ color: "#1e4d8b" }}>
                                                {selectedProject.project_name}
                                            </span>
                                        </>
                                    ) : (
                                        <>
                                            Overall Status of Major Items in{" "}
                                            <span className="tb-color-part" style={{ color: "#1e4d8b" }}>
                                                {selectedType?.name}
                                            </span>{" "}
                                            Projects
                                        </>
                                    )}
                                </h2>

                                <div style={{ width: 70 }}>&nbsp;</div>
                            </div>

                            <div
                                className={styles.projectSection}
                                style={{ display: "flex", flexDirection: "column", gap: 16 }}
                            >

                                {/* Project cards for this drilldown user's assigned projects */}
                                <div
                                    className={styles.projectCards}
                                    style={{
                                        display: "flex",
                                        flexWrap: "wrap",
                                        gap: 12
                                    }}
                                >
                                    {drilldownNode.projectDetails.length === 0 && (
                                        <div className={styles.emptyCell}>No projects assigned</div>
                                    )}
                                    {drilldownNode.projectDetails.map(p => {
                                        const isActive = selectedProject?.project_id === p.project_id;
                                        return (
                                            <div
                                                key={p.project_id}
                                                className={`${styles.projectCard} ${isActive ? styles.active : ""}`}
                                                style={{
                                                    background: isActive ? "#1e4d8b" : "#f1f5f9",
                                                    color: isActive ? "#ffffff" : "#111827",
                                                    border: "1px solid #e2e8f0",
                                                    borderRadius: 8,
                                                    padding: "10px 14px",
                                                    cursor: "pointer",
                                                    fontSize: 14,
                                                    fontWeight: 600
                                                }}
                                                onClick={() => {
                                                    handleSelectDrilldownProject(p);
                                                    sessionStorage.setItem("projectName", p.project_name);
                                                }}
                                            >
                                                {p.project_name}
                                            </div>
                                        );
                                    })}
                                </div>

                                {/* Stats table — full width below the cards */}
                                <div
                                    className={styles.statsBox}
                                    style={{
                                        background: "#ffffff",
                                        border: "1px solid #e2e8f0",
                                        borderRadius: 8,
                                        padding: 16
                                    }}
                                >
                                    <table
                                        className={styles.projectInnerTable}
                                        style={{
                                            width: "100%",
                                            borderCollapse: "collapse",
                                            background: "#ffffff"
                                        }}
                                    >
                                        <thead>
                                            <tr>
                                                {columns.map((col, i) => (
                                                    <th
                                                        key={i}
                                                        style={{
                                                            textAlign: "left",
                                                            padding: "10px 12px",
                                                            background: "#1e4d8b",
                                                            color: "#ffffff",
                                                            fontSize: 13,
                                                            fontWeight: 700,
                                                            borderBottom: "1px solid #e2e8f0"
                                                        }}
                                                    >
                                                        {col.header}
                                                    </th>
                                                ))}
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {rowsData.length > 0 ? (
                                                rowsData.map((row, index) => {
                                                    const fp = parseFloat(row.financial_progress);
                                                    const fpDisplay = isNaN(fp) ? "0.00" : fp.toFixed(2);
                                                    return (
                                                        <tr
                                                            key={index}
                                                            style={{
                                                                background: index % 2 === 0 ? "#ffffff" : "#f8fafc"
                                                            }}
                                                        >
                                                            <td style={{ padding: "10px 12px", borderBottom: "1px solid #e2e8f0" }}>
                                                                {row.item}
                                                            </td>
                                                            <td style={{ padding: "10px 12px", borderBottom: "1px solid #e2e8f0" }}>
                                                                {row.unit}
                                                            </td>
                                                            <td style={{ padding: "10px 12px", borderBottom: "1px solid #e2e8f0" }}>
                                                                {Number(row.scope).toLocaleString("en-IN")}
                                                            </td>
                                                            <td style={{ padding: "10px 12px", borderBottom: "1px solid #e2e8f0" }}>
                                                                {Number(row.completed).toLocaleString("en-IN")}
                                                            </td>
                                                            <td style={{ padding: "10px 12px", borderBottom: "1px solid #e2e8f0" }}>
                                                                {fpDisplay} %
                                                            </td>
                                                            <td style={{ padding: "10px 12px", borderBottom: "1px solid #e2e8f0" }}>
                                                                {row.revised_target_date || "-"}
                                                            </td>
                                                        </tr>
                                                    );
                                                })
                                            ) : (
                                                <tr>
                                                    <td colSpan={columns.length} style={{ textAlign: "center", padding: 16 }}>
                                                        No Data
                                                    </td>
                                                </tr>
                                            )}
                                        </tbody>
                                    </table>

                                    {selectedProject && (
                                        <div className={styles.viewDashboard} style={{ marginTop: 16, textAlign: "center" }}>
                                            <button
                                                style={{
                                                    background: "#1e4d8b",
                                                    color: "#fff",
                                                    border: "none",
                                                    borderRadius: 6,
                                                    padding: "10px 20px",
                                                    cursor: "pointer",
                                                    fontWeight: 600
                                                }}
                                                onClick={() => {
                                                    const realProjectId = resolveRealProjectId(selectedProject);
                                                    navigate(`/Works?project_id=${realProjectId}`);
                                                }}
                                            >
                                                View Dashboard
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </>
                    ) : (
                        <div className={styles.innerLayout}>

                            <div className={styles.projList}>
                                {drilldownNode.projectDetails.length === 0 && (
                                    <div className={styles.emptyCell}>No projects assigned</div>
                                )}
                                {drilldownNode.projectDetails.map(p => (
                                    <div
                                        key={p.project_id}
                                        className={`${styles.projCard} ${
                                            selectedProject && selectedProject.project_id === p.project_id
                                                ? styles.projCardActive
                                                : ""
                                        }`}
                                        onClick={() => handleSelectDrilldownProject(p)}
                                    >
                                        {p.project_name}
                                        <div className={styles.projCardSub}>
                                            {p.project_type_name || "Type N/A"}
                                        </div>
                                    </div>
                                ))}
                            </div>

                            <table className={styles.innerTable}>
                                <thead>
                                    <tr>
                                        {columns.map(col => (
                                            <th key={col.key}>{col.header}</th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody>
                                    {rowsData.length === 0 && (
                                        <tr>
                                            <td colSpan={columns.length} className={styles.emptyCell}>
                                                No data available for this project
                                            </td>
                                        </tr>
                                    )}
                                    {rowsData.map((row, idx) => (
                                        <tr key={idx}>
                                            {columns.map(col => (
                                                <td key={col.key}>{row[col.key]}</td>
                                            ))}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>

                        </div>
                    )}
                </div>
            )}

        </div>
    );
}
