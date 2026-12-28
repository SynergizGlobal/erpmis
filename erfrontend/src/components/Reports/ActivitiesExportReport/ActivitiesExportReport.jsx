import React, { useEffect, useState } from "react";
import styles from "./ActivitiesExportReport.module.css";
import api from "../../../api/axiosInstance";
import { API_BASE_URL } from "../../../config";

const asArray = (response) => {
  const data = response?.data;
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data?.content)) return data.content;
  return [];
};

const getErrorMessage = async (error, fallback) => {
  const data = error?.response?.data;

  if (data instanceof Blob) {
    try {
      const text = await data.text();
      if (text) {
        try {
          const parsed = JSON.parse(text);
          return parsed?.message || parsed?.detail || parsed?.error || text;
        } catch {
          return text;
        }
      }
    } catch {
      // Use the fallback below.
    }
  }

  if (typeof data === "string") return data;
  if (data && typeof data === "object") {
    return data.message || data.detail || data.error || fallback;
  }

  return error?.message || fallback;
};

export default function ActivitiesExportReport() {
  const [projectOptions, setProjectOptions] = useState([]);
  const [contractOptions, setContractOptions] = useState([]);

  const [projectId, setProjectId] = useState("");
  const [contractId, setContractId] = useState("");

  const [loadingProjects, setLoadingProjects] = useState(false);
  const [loadingContracts, setLoadingContracts] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadProjects = async (selectedContractId) => {
    setLoadingProjects(true);
    try {
      const response = await api.get(
        `${API_BASE_URL}/api/activities-export/projects`,
        {
          params: selectedContractId
            ? { contract_id: selectedContractId }
            : {},
          withCredentials: true,
        }
      );

      const projects = asArray(response);
      setProjectOptions(
        projects.map((project) => ({
          value: String(project.project_id ?? ""),
          label: `${project.project_id ?? ""} - ${project.project_name ?? ""}`,
        })).filter((option) => option.value !== "")
      );

      // A contract may map to a single project. Select it automatically.
      if (selectedContractId && projects.length === 1) {
        setProjectId(String(projects[0].project_id));
      }
    } catch (loadError) {
      console.error("Error loading projects", loadError);
      setProjectOptions([]);
      setError("Unable to load projects. Please try again.");
    } finally {
      setLoadingProjects(false);
    }
  };

  const loadContracts = async (selectedProjectId) => {
    setLoadingContracts(true);
    try {
      const response = await api.get(
        `${API_BASE_URL}/api/activities-export/contracts`,
        {
          params: selectedProjectId
            ? { project_id: selectedProjectId }
            : {},
          withCredentials: true,
        }
      );

      setContractOptions(
        asArray(response)
          .map((contract) => ({
            value: String(contract.contract_id_fk ?? ""),
            label: `${contract.contract_id_fk ?? ""} - ${
              contract.contract_short_name ?? ""
            }`,
          }))
          .filter((option) => option.value !== "")
      );
    } catch (loadError) {
      console.error("Error loading contracts", loadError);
      setContractOptions([]);
      setError("Unable to load contracts. Please try again.");
    } finally {
      setLoadingContracts(false);
    }
  };

  useEffect(() => {
    loadProjects();
    loadContracts();
    // Initial dropdown loading only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleProjectChange = (event) => {
    const selectedProjectId = event.target.value;
    setProjectId(selectedProjectId);
    setContractId("");
    setContractOptions([]);
    setError("");
    setSuccess("");
    loadContracts(selectedProjectId || undefined);
  };

  const handleContractChange = (event) => {
    const selectedContractId = event.target.value;
    setContractId(selectedContractId);
    setError("");
    setSuccess("");

    if (selectedContractId) {
      loadProjects(selectedContractId);
    } else {
      loadProjects();
      loadContracts(projectId || undefined);
    }
  };

  const handleReset = () => {
    setProjectId("");
    setContractId("");
    setProjectOptions([]);
    setContractOptions([]);
    setError("");
    setSuccess("");
    loadProjects();
    loadContracts();
  };

  const handleGenerateReport = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    setGenerating(true);

    try {
      const response = await api.post(
        "/api/activities-export/generate",
        {
          contract_id_fk: contractId,
          project_id: projectId,
        },
        {
          responseType: "blob",
          withCredentials: true,
        }
      );

      // Some backends return an error message as a blob even when the request
      // uses responseType: "blob". Detect that instead of downloading it as Excel.
      const contentType = response.headers?.["content-type"] || "";
      if (contentType.includes("application/json") || contentType.includes("text/")) {
        const responseText = await new Blob([response.data]).text();
        throw new Error(responseText || "The server did not return an Excel file.");
      }

      const blob = new Blob([response.data], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });
      const url = window.URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      const timestamp = new Date().toISOString().replace(/[:.]/g, "-");

      anchor.href = url;
      anchor.download = `Activities_Export_Report_${timestamp}.xlsx`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.URL.revokeObjectURL(url);

      setSuccess("Activities Excel report generated and downloaded successfully.");
    } catch (generateError) {
      const message = await getErrorMessage(
        generateError,
        "Unable to generate the activities report. Please try again."
      );
      setError(message);
      console.error("Error generating activities report", generateError);
    } finally {
      setGenerating(false);
    }
  };

  return (
    <main className={styles["activities-page"]}>
      <header className={styles["activities-header"]}>
        <h2>Activities Export Report</h2>
		<p>
		  Select a project and contract to filter the activities, or leave both blank to download all activities.
		</p>
      </header>

      <form className={styles["activities-card"]} onSubmit={handleGenerateReport}>
	  <div className={styles["activities-fields"]}>
	    <div className={styles["activities-field"]}>
	      <label htmlFor="activities-project">
	        Project ({projectOptions.length} available)
	      </label>

	      <select
	        id="activities-project"
	        value={projectId}
	        onChange={handleProjectChange}
	        disabled={loadingProjects || generating}
	      >
	        <option value="">
	          {loadingProjects ? "Loading projects..." : "Select project"}
	        </option>

	        {projectOptions.map((project) => (
	          <option key={project.value} value={project.value}>
	            {project.label}
	          </option>
	        ))}
	      </select>
	    </div>

	    <div className={styles["activities-field"]}>
	      <label htmlFor="activities-contract">
	        Contract ({contractOptions.length} available)
	      </label>

	      <select
	        id="activities-contract"
	        value={contractId}
	        onChange={handleContractChange}
	        disabled={loadingContracts || generating}
	      >
	        <option value="">
	          {loadingContracts ? "Loading contracts..." : "Select contract"}
	        </option>

	        {contractOptions.map((contract) => (
	          <option key={contract.value} value={contract.value}>
	            {contract.label}
	          </option>
	        ))}
	      </select>
	    </div>
	  </div>

        {generating && (
          <div className={styles["activities-loading"]} role="status" aria-live="polite">
            <span className={styles.spinner} aria-hidden="true" />
            <div>
              <strong>Generating activities report...</strong>
              <p>Please wait while the Excel file is being prepared. Do not close this page.</p>
            </div>
          </div>
        )}

        <div className={styles["activities-actions"]}>
          <button
            type="button"
            className={styles["activities-reset"]}
            onClick={handleReset}
            disabled={generating || loadingProjects || loadingContracts}
          >
            Reset
          </button>
          <button
            type="submit"
            className={styles["activities-generate"]}
            disabled={
              generating ||
              loadingProjects ||
              loadingContracts 
            }
          >
            {generating && <span className={styles["button-spinner"]} aria-hidden="true" />}
            {generating ? "Generating Excel..." : "Generate Report"}
          </button>
        </div>

        {error && (
          <div className={`${styles["activities-alert"]} ${styles.error}`} role="alert">
            {error}
          </div>
        )}
        {success && (
          <div className={`${styles["activities-alert"]} ${styles.success}`} role="status">
            {success}
          </div>
        )}
      </form>
    </main>
  );
}
