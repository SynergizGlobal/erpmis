import React, { useEffect, useMemo, useState } from "react";
import styles from "./Home.module.css";
import { API_BASE_URL } from "../../config";

const BRANCH_ORDER = ["I", "II", "III", "IV"];

function extractBranch(designation) {
    if (!designation) return null;
    const tokens = designation
        .toString()
        .toUpperCase()
        .split(/[\/\-\s]+/)
        .filter(Boolean);
    return tokens.find(t => BRANCH_ORDER.includes(t)) || null;
}

function normalize(str) {
    return (str || "").toString().trim().toUpperCase().replace(/\s+/g, " ");
}

export default function Home() {

    const [chartData, setChartData] = useState([]);
    const [chartLoading, setChartLoading] = useState(true);
    const [dataLoading, setDataLoading] = useState(true);

    const loginUser = JSON.parse(localStorage.getItem("user")) || {};
    const designation = localStorage.getItem("designation") || "";
    const userRoleName = localStorage.getItem("userRoleNameFk") || "";
    const userType = localStorage.getItem("userTypeFk") || "";

    // CAO login — designation may be "CAO", "CAO/C/WCR", etc.
    const isCAO =
        designation.toUpperCase().startsWith("CAO") ||
        userRoleName.toUpperCase() === "CAO";

    const looksLikeDy =
        designation.toUpperCase().includes("DY") ||
        designation.toUpperCase().includes("DEPUTY");

    // Branch extracted directly from own designation — works for CE
    // ("CE/C-I/HQ" -> "I") but NOT for Dy designations that carry a
    // location instead of a branch number ("Dy.CE/C/BPL" -> null).
    const ownDesignationBranch = extractBranch(designation);

    const isCE = !isCAO && !looksLikeDy && !!ownDesignationBranch;
    const isDYCE = !isCAO && looksLikeDy;

    const [projects, setProjects] = useState([]);
    const [projectTypes, setProjectTypes] = useState([]);
    const [selectedType, setSelectedType] = useState(null);
    const [selectedProject, setSelectedProject] = useState(null);
    const [projectListByType, setProjectListByType] = useState([]);

    // For a Dy login, resolve their branch by finding a contract row
    // where they are the assigned deputy, then reading the branch off
    // the paired HOD's designation on that same row.
    const dyOwnBranch = useMemo(() => {
        if (!isDYCE || chartData.length === 0) return null;

        const match = chartData.find(item => {
            const idMatches =
                loginUser.userId &&
                item.dy_hod_user_id_fk &&
                String(item.dy_hod_user_id_fk) === String(loginUser.userId);

            const nameMatches =
                normalize(item.dy_hod_designation) === normalize(designation);

            return idMatches || nameMatches;
        });

        return match ? extractBranch(match.hod_designation) : null;
    }, [chartData, isDYCE, designation, loginUser.userId]);

    // Effective branch for the logged-in user, whichever role they are
    const loginBranch = isCE ? ownDesignationBranch : (isDYCE ? dyOwnBranch : null);

    const isOwnBranch = (ceNode) => {
        const ceBranch = extractBranch(ceNode.name);
        return !!loginBranch && !!ceBranch && loginBranch === ceBranch;
    };

    const isOwnDyNode = (dyNode) => {
        if (dyNode.id && loginUser.userId && String(dyNode.id) === String(loginUser.userId)) {
            return true;
        }
        return normalize(dyNode.name) === normalize(designation);
    };

    const isBranchVisible = (ceNode) => {
        if (isCAO) return true;
        if (isCE) return isOwnBranch(ceNode);
        if (isDYCE) return isOwnBranch(ceNode);
        return false;
    };

    const isDyVisible = (ceNode, dyNode) => {
        if (isCAO) return true;
        if (isCE) return isOwnBranch(ceNode);
        if (isDYCE) return isOwnDyNode(dyNode);
        return false;
    };

    const canClickCE = (ceNode) => isBranchVisible(ceNode);
    const canClickDY = (ceNode, dyNode) => isDyVisible(ceNode, dyNode);

    useEffect(() => {
        fetch(`${API_BASE_URL}/projects/api/organizationChart`, {
            credentials: "include"
        })
            .then(res => res.json())
            .then(data => {
                console.log("API DATA :", data);
                setChartData(Array.isArray(data) ? data : []);
            })
            .catch(err => console.error(err))
            .finally(() => setChartLoading(false));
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

    const organization = useMemo(() => {

        const branchProjects = {};
        const dyNodes = {};
        const allProjectIds = new Set();

        chartData.forEach(item => {

            const projectId = item.project_id;
            if (!projectId) return;

            allProjectIds.add(projectId);

            const branch = extractBranch(item.hod_designation);
            if (!branch) return;

            if (!branchProjects[branch]) branchProjects[branch] = new Set();
            branchProjects[branch].add(projectId);

            const dyDesignation = item.dy_hod_designation;
            const dyId = item.dy_hod_user_id_fk || dyDesignation;

            if (dyDesignation) {
                if (!dyNodes[branch]) dyNodes[branch] = new Map();
                if (!dyNodes[branch].has(dyId)) {
                    dyNodes[branch].set(dyId, {
                        id: dyId,
                        name: dyDesignation,
                        projects: new Set()
                    });
                }
                dyNodes[branch].get(dyId).projects.add(projectId);
            }
        });

        const children = BRANCH_ORDER.map(branch => {
            const dyList = dyNodes[branch]
                ? Array.from(dyNodes[branch].values()).map(dy => ({
                      id: dy.id,
                      name: dy.name,
                      projects: dy.projects.size
                  }))
                : [];

            const displayDyList = dyList.length > 0
                ? dyList
                : [{ id: `${branch}_none`, name: "Not Assigned", projects: 0 }];

            return {
                id: `CE/C/${branch}`,
                name: `CE/C/${branch}`,
                projects: branchProjects[branch] ? branchProjects[branch].size : 0,
                children: displayDyList
            };
        });

        return {
            designation: "CAO",
            projectCount: allProjectIds.size,
            children
        };

    }, [chartData]);



    const loading = chartLoading || dataLoading;

    if (loading) {
        return <div className={styles.chart}>Loading organization chart...</div>;
    }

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
                    <div className={styles.statAccent} style={{ background: "#1E3A5F" }} />
                    <div className={styles.statLabel}>
                        <i className="ti ti-briefcase" aria-hidden="true" /> TOTAL PROJECTS
                    </div>
                    <div className={styles.statValue}>
                        {globalStats.total}{" "}
                        <span className={styles.statUnit}>projects</span>
                    </div>
                </div>

                <div className={styles.statCard}>
                    <div className={styles.statAccent} style={{ background: "#EC1F24" }} />
                    <div className={styles.statLabel}>
                        <i className="ti ti-ruler" aria-hidden="true" /> TOTAL LENGTH
                    </div>
                    <div className={styles.statValue}>
                        {globalStats.totalLength}{" "}
                        <span className={styles.statUnit}>km</span>
                    </div>
                </div>

                <div className={styles.statCard}>
                    <div className={styles.statAccent} style={{ background: "#3B6D11" }} />
                    <div className={styles.statLabel}>
                        <i className="ti ti-check-circle" aria-hidden="true" /> COMMISSIONED
                    </div>
                    <div className={styles.statValue}>
                        {globalStats.commissioned}{" "}
                        <span className={styles.statUnit}>km</span>
                    </div>
                </div>
            </div>

            <div className={styles.chart}>

                <div className={styles.root}>
                    <div className={styles.card}>
                        <h3>{organization.designation}</h3>
                        <span>{organization.projectCount} Projects</span>
                    </div>
                </div>

                <div className={styles.children}>
                    {organization.children.map(hod => (
                        <div key={hod.id} className={styles.node}>
                            <div
                                className={`${styles.card} ${
                                    canClickCE(hod) ? styles.clickable : styles.disabled
                                }`}
                                onClick={() => {
                                    if (!canClickCE(hod)) return;
                                    console.log("CE Clicked", hod);
                                }}
                            >
                                <h3>{hod.name}</h3>
                                <span>{hod.projects} Projects</span>
                            </div>

							{hod.children.length > 0 && (
							    <div className={styles.children}>
							        {hod.children.map(dy => (
							            <div
							                key={dy.id}
							                className={`${styles.card} ${
							                    canClickDY(hod, dy)
							                        ? styles.clickable
							                        : styles.disabled
							                }`}
							                onClick={() => {
							                    if (!canClickDY(hod, dy)) return;

							                    console.log("DY Clicked", dy);
							                }}
							            >
							                <h3>{dy.name}</h3>
							                <span>{dy.projects} Projects</span>
							            </div>
							        ))}
							    </div>
							)}
                        </div>
                    ))}
                </div>

            </div>
        </div>
    );
}