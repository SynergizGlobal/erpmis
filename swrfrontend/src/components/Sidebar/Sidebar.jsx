import React, { useState, useEffect } from "react";
import { NavLink } from "react-router-dom";
import styles from "./Sidebar.module.css";

// import homeIcon from "../../assets/images/icons/home.svg";
// import modulesIcon from "../../assets/images/icons/modules.svg";
// import worksIcon from "../../assets/images/icons/works.svg";
// import updateFormsIcon from "../../assets/images/icons/updateForms.svg";
// import reportsIcon from "../../assets/images/icons/reports.svg";
// import documentsIcon from "../../assets/images/icons/documents.svg";
// import quickLinksIcon from "../../assets/images/icons/quickLinks.svg";
// import adminIcon from "../../assets/images/icons/admin.svg";
// import rfiIcon from "../../assets/images/icons/rfiIcon.svg";
import { API_BASE_URL } from "../../config";
import axios from "axios";
export default function Sidebar({ sidebarOpen, setSidebarOpen, sidebarRef }) {

  const [modulesOpen, setModulesOpen] = useState(false);
  const [worksOpen, setWorksOpen] = useState(false);

  const [projectTypes, setProjectTypes] = useState([]);
  const [projects, setProjects] = useState([]);
  const [openType, setOpenType] = useState(null);
  const [rfiOpen, setRfiOpen] = useState(false);
  const [mailOpen, setMailOpen] = useState(false);
  const [rdsoOpen, setRdsoOpen] = useState(false);
  
  const userRole = localStorage.getItem("userRoleNameFk")?.toLowerCase();


  const handleLinkClick = () => {
    if (window.innerWidth <= 767) {
      setSidebarOpen(false);
    }
  };

  /* -----------------------------
     Load Data
  ------------------------------*/
  useEffect(() => {

    console.log("Calling projectTypes API");

    fetch(`${API_BASE_URL}/projects/api/projectTypes`)
      .then(res => res.json())
      .then(data => {
        console.log("Project Types:", data);
        setProjectTypes(Array.isArray(data) ? data : []);
      })
      .catch(err => console.error("Error projectTypes:", err));

    console.log("Calling project list API");

    fetch(`${API_BASE_URL}/projects/api/getProjectList`)
      .then(res => res.json())
      .then(data => {
        console.log("Projects:", data);
        setProjects(Array.isArray(data) ? data : []);
      })
      .catch(err => console.error("Error projects:", err));

  }, []);


  /* -----------------------------
     Toggle Project Type
  ------------------------------*/
  const loadProjects = (typeId) => {

    console.log("Clicked Project Type:", typeId);

    if (openType === typeId) {
      setOpenType(null);
    } else {
      setOpenType(typeId);
    }

  };
  const handleRFIClick = async (e) => {
    e.preventDefault();

    try {
      // Step 1: Get the redirect URL from your backend
      const response = await fetch(`${API_BASE_URL}/rfi/redirect`, {
        method: 'GET',
        credentials: 'include',
        headers: { 'Accept': 'application/json' }
      });

      if (!response.ok) {
        const errorText = await response.text();
        alert(`SWR Error: ${response.status} - ${errorText}`);
        return;
      }

      const data = await response.json();
      console.log('Received redirect URL:', data.redirectUrl);

      if (!data.redirectUrl) {
        alert('Error: Empty redirect URL received');
        return;
      }

      // Step 2: Just open the URL directly — no fetch needed!
      window.open(data.redirectUrl, '_blank');

    } catch (error) {
      //console.error('RFI redirect error:', error);
      alert('Error redirecting to RFI: ' + error.message);
    }
  };
  
  
  
  
  const [rfiMenuAccess, setRfiMenuAccess] = useState(null);
  const [rfiMenuLoading, setRfiMenuLoading] = useState(true);

  const userType = localStorage.getItem("userTypeFk");
  const userId = localStorage.getItem("userId");

  useEffect(() => {
      let cancelled = false;

      const fetchRfiMenuAccess = async () => {
          setRfiMenuLoading(true);

          try {
              const response = await axios.get(
                  `${API_BASE_URL}/rfi/menu-access`,
                  {
                      params: {
                          userRole,
                          userType,
                          userId
                      }
                  }
              );

              if (!cancelled) {
                  setRfiMenuAccess(response.data);
              }
          } catch (error) {
              console.error(
                  "Failed to load RFI menu access:",
                  error
              );

              if (!cancelled) {
                  setRfiMenuAccess(null);
              }
          } finally {
              if (!cancelled) {
                  setRfiMenuLoading(false);
              }
          }
      };

      if (userId && userRole) {
          fetchRfiMenuAccess();
      } else {
          setRfiMenuAccess(null);
          setRfiMenuLoading(false);
      }

      return () => {
          cancelled = true;
      };
  }, [userRole, userType, userId]);
  
  
  
  return (
    <aside
      ref={sidebarRef}
      className={`sidebar ${styles.sidebar} ${sidebarOpen ? styles.open : ""}`}
    >

      <ul onClick={handleLinkClick}>

        {/* Home */}
        <li>
          <NavLink
            to="/home"
            className={({ isActive }) =>
              isActive ? styles.activeLink : undefined
            }
          >
            {/* <img src={homeIcon} width="25" height="25" /> */}
            <span className={styles.navIcon}>🏠</span>
            <div className={styles.navName}>Home</div>
          </NavLink>
        </li>

        {/* Modules */}


        {/* Works Dynamic */}
        <li>

          <div
            className={styles.dropdownHeader}
            onClick={() => setWorksOpen(!worksOpen)}
          >
            {/* <img src={worksIcon} width="25" height="25" /> */}
            <span className={styles.navIcon}>🏗️</span>
            <div className={styles.navName}>Works</div>
            <span className={styles.arrow}>{worksOpen ? "▲" : "▼"}</span>
          </div>

          {worksOpen && (

            <ul className={styles.submenu}>

              {projectTypes.length === 0 && (
                <li>Loading Project Types...</li>
              )}

              {projectTypes.map(type => {

                const filteredProjects = projects.filter(
                  p => p.project_type_id_fk === type.project_type_id
                );

                return (
                  <li key={type.project_type_id}>

                    <div
                      className={styles.dropdownHeader}
                      onClick={(e) => {
                        e.stopPropagation();
                        loadProjects(type.project_type_id);
                      }}
                    >
                      {type.project_type_name}

                      <span className={styles.arrow}>
                        {openType === type.project_type_id ? "▲" : "▼"}
                      </span>
                    </div>

                    {openType === type.project_type_id && (

                      <ul className={styles.submenu}>

                        {filteredProjects.length === 0 && (
                          <li>No Projects Found</li>
                        )}

						{filteredProjects.map(project => (
						  <li key={project.project_id}>
						    <NavLink
						      to={`/Works?project_id=${project.project_id}`}
						      onClick={() => {
						        sessionStorage.setItem("projectName", project.project_name);
						        sessionStorage.setItem("projectId", project.project_id);
						      }}
						    >
						      {project.project_name}
						    </NavLink>
						  </li>
						))}

                      </ul>

                    )}

                  </li>
                );
              })}

            </ul>

          )}

        </li>

        {/* Update Forms */}
        <li>
          <NavLink to="/updateforms" className={({ isActive }) => isActive ? styles.activeLink : undefined}>
            {/* <img src={updateFormsIcon} width="25" height="25" /> */}
            <span className={styles.navIcon}>📋</span>
            <div className={styles.navName}>Update Forms</div>
          </NavLink>
        </li>

        {/* Reports */}
        <li>
          <NavLink to="/reports" className={({ isActive }) => isActive ? styles.activeLink : undefined}>
            {/* <img src={reportsIcon} width="25" height="25" /> */}
            <span className={styles.navIcon}>📊</span>
            <div className={styles.navName}>Reports</div>
          </NavLink>
        </li>

        {/* Documents */}
        <li>
          <NavLink to="/documents" className={({ isActive }) => isActive ? styles.activeLink : undefined}>
            {/* <img src={documentsIcon} width="25" height="25" /> */}
            <span className={styles.navIcon}>📁</span>
            <div className={styles.navName}>Documents</div>
          </NavLink>
        </li>

        {/* RDSO Drawings */}
        <li>
          <div className={styles.dropdownHeader} onClick={() => setRdsoOpen(!rdsoOpen)}>
            <span className={styles.navIcon}>📃</span>
            <div className={styles.navName}>RDSO Drawings</div>
            <span className={styles.arrow}>{rdsoOpen ? "▲" : "▼"}</span>
          </div>
          {rdsoOpen && (
            <ul className={styles.submenu}>
              <li>
                <NavLink to="/rdso-digital-library" className={({ isActive }) => isActive ? styles.activeLink : undefined} onClick={handleLinkClick}>
                  RDSO Digital Library
                </NavLink>
              </li>
              <li>
                <NavLink to="/rdso-revision-monitor" className={({ isActive }) => isActive ? styles.activeLink : undefined} onClick={handleLinkClick}>
                  Revision Monitor
                </NavLink>
              </li>
            </ul>
          )}
        </li>
		
		{userRole?.includes("it admin") && (
			<li>
				<NavLink
					to="/admin"
					className={({ isActive }) =>
						isActive ? styles.activeLink : undefined
					}
				>
					{/* <img
						src={adminIcon}
						width="25"
						height="25"
						alt="Admin"
					/> */}
					<span className={styles.navIcon}>⚙️</span>
					<div className={styles.navName}>Admin</div>
				</NavLink>
			</li>
		)}

        

		{/* RFI */}
		{!rfiMenuLoading && rfiMenuAccess && (
		    (
		        rfiMenuAccess.showHome ||
		        rfiMenuAccess.showMaterialRfi ||
		        rfiMenuAccess.showWorkRfi ||
		        rfiMenuAccess.showQualitySafetyRfi ||
		        rfiMenuAccess.showInspection ||
		        rfiMenuAccess.showValidation ||
		        rfiMenuAccess.showRfiLog ||
		        rfiMenuAccess.showAssignExecutive ||
		        rfiMenuAccess.showReferenceForms
		    ) && (
		        <li>
		            <div
		                className={styles.dropdownHeader}
		                onClick={() => setRfiOpen(!rfiOpen)}
		            >
		                <span className={styles.navIcon}>📋</span>

		                <div className={styles.navName}>RFI</div>

		                <span className={styles.arrow}>
		                    {rfiOpen ? "▲" : "▼"}
		                </span>
		            </div>

		            {rfiOpen && (
		                <ul className={styles.submenu}>

		                    {/* Home */}
		                    {rfiMenuAccess.showHome && (
		                        <li>
		                            <NavLink to="/rfi/home">
		                                Home
		                            </NavLink>
		                        </li>
		                    )}

		                    {/* Create Material RFI */}
		                    {rfiMenuAccess.showMaterialRfi && (
		                        <li>
		                            <NavLink to="/rfi/material-list">
		                                Material RFI
		                            </NavLink>
		                        </li>
		                    )}

		                    {/* Create Work RFI */}
		                    {rfiMenuAccess.showWorkRfi && (
		                        <li>
		                            <NavLink to="/rfi/work-list">
		                                Work RFI
		                            </NavLink>
		                        </li>
		                    )}

		                    {/* Create Quality/Safety RFI */}
		                    {rfiMenuAccess.showQualitySafetyRfi && (
		                        <li>
		                            <NavLink to="/rfi/quality-safety-list">
		                                Quality/Safety RFI
		                            </NavLink>
		                        </li>
		                    )}

		                    {/* Inspection */}
		                    {rfiMenuAccess.showInspection && (
		                        <li>
		                            <NavLink to="/rfi/inspection">
		                                Inspection
		                            </NavLink>
		                        </li>
		                    )}

		                    {/* Validation */}
		                    {rfiMenuAccess.showValidation && (
		                        <li>
		                            <NavLink to="/rfi/validation">
		                                Validation
		                            </NavLink>
		                        </li>
		                    )}

		                    {/* RFI Log */}
		                    {rfiMenuAccess.showRfiLog && (
		                        <li>
		                            <NavLink to="/rfi/log">
		                                RFI Log
		                            </NavLink>
		                        </li>
		                    )}

		                    {/* Admin-only menus */}
		                    {rfiMenuAccess.showAssignExecutive && (
		                        <li>
		                            <NavLink to="/rfi/assign-executive">
		                                Assign Executive
		                            </NavLink>
		                        </li>
		                    )}

		                    {rfiMenuAccess.showReferenceForms && (
		                        <li>
		                            <NavLink to="/rfi/reference-forms">
		                                Reference Forms
		                            </NavLink>
		                        </li>
		                    )}

		                </ul>
		            )}
		        </li>
		    )
		)}
		
		
		

    {/* Mail */}
		<li>
		  {/* <div
		    className={styles.dropdownHeader}
		    onClick={() => setMailOpen(!mailOpen)}
		  > */}
        <NavLink to="mail/maildashboard">
          <span className={styles.navIcon}>✉️</span>
          <div className={styles.navName}>Mail</div>
          {/* <span className={styles.arrow}>
            {mailOpen ? "▲" : "▼"}
          </span> */}
        </NavLink>
		  {/* </div> */}

		  {/* {mailOpen && (
		    <ul className={styles.submenu}>

          <li>
		        <NavLink to="mail/inbox">
		          Inbox
		        </NavLink>
		      </li>

		      <li>
		        <NavLink to="mail/composemail">
		          Compose mail
		        </NavLink>
		      </li>

          <li>
		        <NavLink to="mail/sentmail">
		          Sent Mail
		        </NavLink>
		      </li>

		      <li>
		        <NavLink to="mail/drafts">
		          Draft
		        </NavLink>
		      </li>

		      <li>
		        <NavLink to="mail/trash">
		          Trash
		        </NavLink>
		      </li>

		      

		    </ul>
		  )} */}
		</li>
		
		<li>
		  <NavLink to="/helpandsupport" className={({ isActive }) => isActive ? styles.activeLink : undefined}>
		    <span className={styles.navIcon}>❓</span>
		    <div className={styles.navName}>Help & Support</div>
		  </NavLink>
		</li>		

      </ul>

    </aside>
  );
}