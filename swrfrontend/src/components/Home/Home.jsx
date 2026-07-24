import React, { useEffect, useMemo, useState } from "react";
import Xarrow, { Xwrapper } from "react-xarrows";
import styles from "./Home.module.css";
import { API_BASE_URL } from "../../config";

import projectIcon from "../../assets/images/icons/briefcase.png";
import lengthIcon from "../../assets/images/icons/ruler.png";
import commissionedIcon from "../../assets/images/icons/badge.png";


export default function Home() {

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

    const projectTypeIdByProjectId = useMemo(() => {
        const map = {};
        projects.forEach(p => {
            if (p.project_id) map[p.project_id] = p.project_type_id_fk;
        });
        return map;
    }, [projects]);

    const projectTypeNameById = useMemo(() => {
        const map = {};
        projectTypes.forEach(t => {
            const id = t.id ?? t.project_type_id;
            const name = t.name ?? t.project_type_name ?? t.type_name;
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
	        (u.userTypeFk ?? u.user_type_fk ?? "").toUpperCase();

	    return {
	        caoUsers: usersByType.filter(u => getType(u) === "CAO"),
	        hodUsers: usersByType.filter(u => getType(u) === "HOD")
	    };
	}, [usersByType]);
	
	const getDyHods = (hodUserId) => {
	    return usersByType.filter(u => {
	        const type = (u.userTypeFk || u.user_type_fk || "").toUpperCase();

	        const reportingTo =
	            u.reporting_to_id_srfk ||
	            u.reportingToIdSrfk;

	        return (
	            type === "DYHOD" &&
	            String(reportingTo).trim() === String(hodUserId).trim()
	        );
	    });
	};

	const getProjectsForUser = (userId) => {
	    return userProjectsMap[userId] || [];
	};

    const handleSelectDrilldownProject = (projectDetail) => {
        setSelectedProject(projectDetail);
        const typeId = projectDetail.project_type_id_fk;
        const typeObj = projectTypes.find(
            t => String(t.id ?? t.project_type_id) === String(typeId)
        );
        setSelectedType(
            typeObj
                ? { id: typeObj.id ?? typeObj.project_type_id, name: typeObj.name ?? typeObj.project_type_name }
                : { id: typeId, name: projectTypeNameByProjectId[projectDetail.project_id] || "Unknown Type" }
        );
    };

    const openDrilldown = (userNode) => {
        const userProjects = getProjectsForUser(userNode.userId);
        setDrilldownNode({ title: userNode.userName, projectDetails: userProjects });
        if (userProjects.length > 0) {
            handleSelectDrilldownProject(userProjects[0]);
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
	        u => (u.userTypeFk || "").toUpperCase() === "CAO"
	    );

	    const caoId = caoUser?.userId;

	    usersByType.forEach(user => {
	        if (!user.projectName) return;

	        const project = {
	            project_id: user.projectId,
	            project_name: user.projectName,
	            project_type_name: user.projectTypeName
	        };

	        // Add to user's own list
	        addProject(user.userId, project);

	        // Add to CAO's list
	        if (caoId && user.userId !== caoId) {
	            addProject(caoId, project);
	        }
	    });

	    return map;
	}, [usersByType]);



	const canClickUser = (userNode) => {
	    if (isCAO) return true;

	    const userId = userNode.userId ?? userNode.user_id;

	    // own card is always clickable
	    if (String(userId) === String(loginUser.userId)) return true;

	    // HOD login: their own DyHODs (reporting_to = this HOD) are clickable too
	    if (isHOD) {
	        const reportingTo =
	            userNode.reporting_to_id_srfk ?? userNode.reportingToIdSrfk;
	        return String(reportingTo).trim() === String(loginUser.userId).trim();
	    }

	    return false;
	};

    const loading = usersLoading || dataLoading;

    if (loading) {
        return <div className={styles.chart}>Loading organization chart...</div>;
    }

	const renderUserCard = (userNode) => {
	    const userId = userNode.userId ?? userNode.user_id;
	    const userName = userNode.userName ?? userNode.user_name;
		const designation = userNode.designation ?? userNode.designation;
	    const projectCount = userNode.projectCount ?? userNode.project_count ?? 0;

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
            <div key={cao.user_id ?? cao.userId}>
                {renderUserCard(cao)}
            </div>
        ))}
    </div>

    {/* ------------ HOD ------------ */}

    <div className={styles.hodRow}>

        {levels.hodUsers.map(hod => {

            const hodId = hod.user_id ?? hod.userId;
            const dyHods = getDyHods(hodId);

            return (

                <div
                    key={hodId}
                    className={styles.hodColumn}
                >

                    {renderUserCard(hod)}
					<Xarrow
					    start={levels.caoUsers[0]?.userId}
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
    const dyId = dy.user_id ?? dy.userId;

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
                <div className={styles.panel}>

                    <div className={styles.breadcrumb}>
                        <span
                            className={styles.breadcrumbLink}
                            onClick={closeDrilldown}
                        >
                            <i className="ti ti-arrow-left" aria-hidden="true" /> Organization Chart
                        </span>
                        <span>/</span>
                        <span>{drilldownNode.title}</span>
                    </div>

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
                </div>
            )}

        </div>
    );
}