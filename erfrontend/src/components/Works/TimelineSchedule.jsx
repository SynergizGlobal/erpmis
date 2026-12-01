import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import Dashboard from "../Dashboard/Dashboard";
import { usePageTitle } from "../../context/PageTitleContext";
import { API_BASE_URL } from "../../config";
import styles from './Works.module.css';
import axios from "axios";


export default function TimelineSchedule() {
  const { saveRouteTitle } = usePageTitle();
  const location = useLocation();
  const navigate = useNavigate();

  const [projectId, setProjectId] = useState(null);
  const [iframeSrc, setIframeSrc] = useState("");
  const [loading, setLoading] = useState(true);

  /* ---------- GET PROJECT ID (PATH + SESSION) ---------- */
  useEffect(() => {
    const segments = location.pathname.split("/").filter(Boolean);
    const last = segments[segments.length - 1];
	const projectName = sessionStorage.getItem("projectName");


    const id =
      last && last !== "timeline-schedule"
        ? last
        : sessionStorage.getItem("projectId");

    if (id) {
      setProjectId(id);
      sessionStorage.setItem("projectId", id);
    }

    saveRouteTitle(
      location.pathname,
	  id ? `Timeline Schedule - ${projectName}` : "Timeline Schedule"
    );
  }, [location.pathname, saveRouteTitle]);

   /* ---------- TRUSTED TICKET ---------- */
  const TABLEAU_BASE_URL = "https://tableau.pmis-swrindianrailways.org";

  const fetchTrustedTicketUrl = async (projectId, view) => {
    try {
      const res = await fetch(`${API_BASE_URL}/tableau/ticket`, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ username: "admin" }),
      });

      const ticket = (await res.text()).trim();
      if (!res.ok || !ticket || ticket === "-1") {
        console.error("Tableau ticket failed:", ticket);
        return "";
      }

      const cleanView = view.replace(/^\/+/, ""); // removes the "//views" double slash
      return `${TABLEAU_BASE_URL}/trusted/${ticket}/${cleanView}`;
    } catch (err) {
      console.error("Trusted ticket error:", err);
      return "";
    }
  };


   /* ---------- LOAD TABLEAU DASHBOARD ---------- */
   useEffect(() => {
     const loadDashboard = async () => {
       if (!projectId) return; // optional
       setLoading(true);

       try {
         const response = await axios.get(`${API_BASE_URL}/execution/link`, {
           params: { level_type: "project", menu_name: "Timeline Schedule" },
           withCredentials: true,
         });

         const dbPath = response.data[0]?.url;
         if (!dbPath) {
           console.error("No dashboard link found in DB");
           setLoading(false);
           return;
         }

         // ✅ FIX: remove existing Tableau params
         const cleanDbPath = dbPath.split("?")[0];

         // keep separator logic (not removed)
         const separator = cleanDbPath.includes("?") ? "&" : "?";

         // ✅ FIX: build clean URL

		 const vizUrl = `${cleanDbPath}?:embed=yes&:toolbar=no&:tabs=no&:showVizHome=no&:display_count=n&project_id=${projectId}`;	 
		 
         // ❗ FIX: correct argument order
         const url = await fetchTrustedTicketUrl(projectId, vizUrl);

         setIframeSrc(url);

       } catch (err) {
         console.error("Failed to load dashboard URL from DB:", err);
       } finally {
         setLoading(false);
       }
     };

     loadDashboard();
   }, [projectId]);

  return (
    <Dashboard>
      <div className={styles.dashboardFrame} style={{ marginTop: 20, height: "80vh", position: "relative" }}>
        
        {/* ---------- BACK BUTTON ---------- */}
        <button
          onClick={() => navigate(`/Works?project_id=${projectId}`)}
          style={{
            position: "absolute",
            top: 0,
            right: 10,
            zIndex: 9999,
            padding: "6px 12px",
            borderRadius: "4px",
            border: "none",
            background: "#007bff",
            color: "#fff",
            cursor: "pointer",
          }}
        >
          Back
        </button>

        {/* ---------- IFRAME ---------- */}
		{iframeSrc && (
		  <iframe
		    title="Timeline Schedule"
		    src={iframeSrc}
		    style={{
		      width: "100%",
		      height: "100%",
		      borderRadius: "10px",
		    }}
		    frameBorder="0"
		    allowFullScreen
		  />
		)}
      </div>
    </Dashboard>
  );
}
