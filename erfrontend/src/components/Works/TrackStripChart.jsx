import React, { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import Dashboard from "../Dashboard/Dashboard";
import { usePageTitle } from "../../context/PageTitleContext";
import TrackDashboard from "../Track/TrackDashboard";

export default function TrackStripChart() {
  const { saveRouteTitle } = usePageTitle();
  const location = useLocation();
  const [projectId, setProjectId] = useState(null);

  useEffect(() => {
    const segments = location.pathname.split("/").filter(Boolean);
    const last = segments[segments.length - 1];
    const projectName = sessionStorage.getItem("projectName");
    const id =
      last && last !== "track-strip-chart"
        ? last
        : sessionStorage.getItem("projectId");
    if (id) {
      setProjectId(id);
      sessionStorage.setItem("projectId", id);
    }
    saveRouteTitle(
      location.pathname,
      id ? `Track Strip Chart - ${projectName}` : "Track Strip Chart"
    );
  }, [location.pathname, saveRouteTitle]);

  return (
    <Dashboard>
      <div style={{ marginTop: 20 }}>
        <TrackDashboard projectId={projectId} />
      </div>
    </Dashboard>
  );
}
