import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import Dashboard from "../Dashboard/Dashboard";
import { usePageTitle } from "../../context/PageTitleContext";
import { API_BASE_URL } from "../../config";
import axios from "axios";
import FormationDashboard from "../Formation/FormationDashboard";


export default function ExecutionStripChart() {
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
      last && last !== "execution-strip-chart"
        ? last
        : sessionStorage.getItem("projectId");

    if (id) {
      setProjectId(id);
      sessionStorage.setItem("projectId", id);
    }

    saveRouteTitle(
      location.pathname,
	  id ? `Execution Strip Chart - ${projectName}` : "Execution Strip Chart"
    );
  }, [location.pathname, saveRouteTitle]);



  return (
	<Dashboard>
	  <div style={{ marginTop: 20 }}>
	    <FormationDashboard projectId={projectId} />
	  </div>
	</Dashboard>
  );
}
