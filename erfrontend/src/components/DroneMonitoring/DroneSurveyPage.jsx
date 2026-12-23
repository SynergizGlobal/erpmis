import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { errorMessage, getProjects } from "../../api/droneMonitoringApi";
import DroneSurveySection from "./DroneSurveySection";
import styles from "./DroneMonitoring.module.css";
import Dashboard from "../Dashboard/Dashboard";

/**
 * Stand-alone Drone Survey dashboard page.
 *   /dashboard/drone-survey              -> shows a Project dropdown
 *   /dashboard/drone-survey/:projectId   -> opens that project directly
 */
export default function DroneSurveyPage() {
  const { projectId } = useParams();
  const [projects, setProjects] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    if (projectId) return; // project already known, no dropdown needed
    getProjects()
      .then(setProjects)
      .catch((e) => setError(`Projects could not be loaded. ${errorMessage(e)}`));
  }, [projectId]);

  return (
	<Dashboard>
    <div className={styles.page}>
      <div className={styles.heading}>
        <h2>Drone Survey Dashboard</h2>
      </div>
      <div className="innerPage">
        {error && <p className={`${styles.message} ${styles.error}`} role="alert">{error}</p>}
        <DroneSurveySection projects={projects} projectId={projectId || ""} />
      </div>
    </div>
	</Dashboard>
  );
  
}
