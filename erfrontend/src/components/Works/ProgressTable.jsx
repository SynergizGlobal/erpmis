import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import Dashboard from "../Dashboard/Dashboard";
import { usePageTitle } from "../../context/PageTitleContext";
import { API_BASE_URL } from "../../config";
import styles from './Works.module.css';
import axios from "axios";


export default function ProgressTable() {
  const { saveRouteTitle } = usePageTitle();
  const location = useLocation();
  const navigate = useNavigate();

  const [projectId, setProjectId] = useState(null);
  const [selectedContract, setSelectedContract] = useState("");
  const [contracts, setContracts] = useState([]);
  const [iframeSrc, setIframeSrc] = useState("");
  const [filters, setFilters] = useState([]);
  const [loading, setLoading] = useState(true);



  /* ---------- GET PROJECT ID ---------- */
  useEffect(() => {
    const segments = location.pathname.split("/").filter(Boolean);
    const last = segments[segments.length - 1];
	const projectName = sessionStorage.getItem("projectName");

    const id =
      last && last !== "progress-table-dashboard"
        ? last
        : sessionStorage.getItem("projectId");

    if (id) {
      setProjectId(id);
      sessionStorage.setItem("projectId", id);
    }

    saveRouteTitle(
      location.pathname,
      id ? `Progress Table - ${projectName}` : "Progress Table"
    );
  }, [location.pathname, saveRouteTitle]);

  /* ---------- LOAD CONTRACT LIST ---------- */
  useEffect(() => {
    if (!projectId) return;

    fetch(`${API_BASE_URL}/getFiltersForProgressTable`, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
        project_id: projectId,     
        dashboard_id: 81       
      })
    })
      .then(res => res.json())
      .then(data => {
        console.log("Filters API:", data);
        setFilters(data);
      })
      .catch(err => console.error(err));

  }, [projectId]);
  
    const contractFilter = filters.find(
      f => f.filter_label_name === "Contract"
  );
  
  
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
          params: { level_type: "project", menu_name: "Progress Table" },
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
  <>
     <Dashboard>
 
         <button
           onClick={() => navigate(`/Works?project_id=${projectId}`)}
           style={{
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
    
    <div className={styles.dashboardFrame}>
          <div className={styles.dashboardIframe} >
 
         {/* ---------- IFRAME ---------- */}
         {iframeSrc && (
           <iframe
             key={iframeSrc} 
             title="Progress Table"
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
    <div className={styles.dashboardFilters}>
      {/* ---------- CONTRACT FILTER ---------- */}
      <div
        style={{
          width: "100%",
          background: "#f8f9fa",
          padding: "10px",
          borderRadius: "10px",
          boxShadow: "0 2px 6px rgba(0,0,0,0.2)"		 
         }}
      >
        <div style={{ fontSize: "12px", fontWeight: "bold" }}>
          Contract
        </div>
 
        <select id="contract_id" name="contract_id"
          value={selectedContract}
          onChange={(e) => setSelectedContract(e.target.value)}
          style={{
            width: "100%",
            marginTop: "5px",
            padding: "5px",
            borderRadius: "5px",
            border: "1px solid #ccc",
            fontSize: "12px",
          }}
        >
          <option value="">Select</option>
 
    {contractFilter?.filter?.map((c, index) => (
      <option key={index} value={c.filter_option_id}>
        {c.filter_option_value}
      </option>
    ))}
        </select>
      </div>
    </div>
    </div>
     </Dashboard>
  </>
   );
 }