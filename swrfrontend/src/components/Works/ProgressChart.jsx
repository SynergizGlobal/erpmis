import React, { useEffect, useState, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import Dashboard from "../Dashboard/Dashboard";
import { usePageTitle } from "../../context/PageTitleContext";
import { API_BASE_URL } from "../../config";
import styles from './Works.module.css';

export default function ProgressChart() {
  const { saveRouteTitle } = usePageTitle();
  const location = useLocation();
  const navigate = useNavigate();

  const [projectId, setProjectId] = useState(null);
  const [iframeSrc, setIframeSrc] = useState("");
  const [filterOptions, setFilterOptions] = useState([]);
  const [dynamicFilters, setDynamicFilters] = useState({});

 
  const filtersInitialized = useRef(false);

  /* ---------- GET PROJECT ID ---------- */
  useEffect(() => {
    const segments = location.pathname.split("/").filter(Boolean);
    const last = segments[segments.length - 1];
    const id = last && last !== "progress-chart"
      ? last
      : sessionStorage.getItem("projectId");

    if (id) {
      setProjectId(id);
      sessionStorage.setItem("projectId", id);
    }

    saveRouteTitle(location.pathname, id ? `Progress Chart - ${id}` : "Progress Chart");
  }, [location.pathname, saveRouteTitle]);

  /* ---------- LOAD FILTERS — runs only when projectId changes ---------- */
  useEffect(() => {
    if (!projectId) return;

    filtersInitialized.current = false;  // ✅ Reset on new project

    fetch(`${API_BASE_URL}/getFiltersForProgressTable`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        project_id: projectId,
        dashboard_id: 80,
      }),
    })
      .then(res => res.json())
      .then(data => {
        console.log("Filters received:", data);
        setFilterOptions(data);

        // ✅ Initialize selected values
        const initial = {};
        data.forEach(f => { initial[f.filter_label_name] = "ALL"; });

        filtersInitialized.current = true;  
        setDynamicFilters(initial);
      })
      .catch(err => console.error("Filter fetch error:", err));

  }, [projectId]);  

  /* ---------- LOAD TABLEAU — runs when filters change ---------- */
  useEffect(() => {
    if (!projectId) return;
    if (!filtersInitialized.current) return;  
    if (Object.keys(dynamicFilters).length === 0) return;  

    const loadDashboard = async () => {
      try {
        let params = `projectId=${encodeURIComponent(projectId)}`;

        Object.entries(dynamicFilters).forEach(([label, value]) => {
          if (value && value !== "ALL") {
            const key = label.toLowerCase().replace(/\s+/g, "_");
            params += `&${key}=${encodeURIComponent(value)}`;
          }
        });

        const view =
          `/views/ProgressChart_17667284334730/StructureLevel` +
          `?:showAppBanner=false&:display_count=n&:showVizHome=n` +
          `&:origin=viz_share_link&:toolbar=no&:tabs=no&${params}`;

        const url = await fetchTrustedTicketUrl(view);
        setIframeSrc(url);

      } catch (err) {
        console.error(err);
      }
    };

    loadDashboard();

  }, [projectId, dynamicFilters]);  

  /* ---------- TRUSTED TICKET ---------- */
  const fetchTrustedTicketUrl = async (view) => {
    try {
      const res = await fetch(`${API_BASE_URL}/tableau/ticket`, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          username: "SynTrack",
          client_ip: "10.48.192.7",
        }),
      });
      const ticket = await res.text();
      return `http://115.124.125.227:8000/trusted/${ticket}${encodeURI(view)}`;
    } catch (err) {
      console.error(err);
      return "";
    }
  };

  return (
    <Dashboard>
      <div className={styles.dashboardFrame}>
        <div className={styles.dashboardIframe}>
          <button
            onClick={() => navigate(`/Works?project_id=${projectId}`)}
            style={{
              marginBottom: "10px", padding: "6px 12px",
              borderRadius: "4px", border: "none",
              background: "#007bff", color: "#fff", cursor: "pointer",
            }}
          >
            Back
          </button>

          {iframeSrc && (
            <iframe
              key={iframeSrc}
              title="Progress Chart"
              src={iframeSrc}
              style={{ width: "100%", height: "100%", borderRadius: "10px" }}
              frameBorder="0"
              allowFullScreen
            />
          )}
        </div>

        {/* ---------- DYNAMIC FILTERS ---------- */}
        <div className={styles.dashboardFilters}>
          {filterOptions.map((filterObj) => (
            <div
              key={filterObj.filter_label_name}
              style={{
                width: "100%", background: "#f8f9fa",
                padding: "10px", borderRadius: "10px",
                boxShadow: "0 2px 6px rgba(0,0,0,0.2)",
                marginBottom: "10px",
              }}
            >
              <div style={{ fontSize: "12px", fontWeight: "bold", marginBottom: "5px" }}>
                {filterObj.filter_label_name}
              </div>
              <select
                value={dynamicFilters[filterObj.filter_label_name] || "ALL"}
                onChange={(e) =>
                  setDynamicFilters(prev => ({
                    ...prev,
                    [filterObj.filter_label_name]: e.target.value
                  }))
                }
                style={{
                  width: "100%", padding: "5px",
                  borderRadius: "5px", border: "1px solid #ccc",
                  fontSize: "12px",
                }}
              >
                <option value="ALL">ALL</option>
                {filterObj.filter?.map((c, i) => (
                  <option key={i} value={c.filter_option_id}>
                    {c.filter_option_value}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>
      </div>
    </Dashboard>
  );
}