import React, { useEffect, useState } from "react";
import styles from "./RFISummaryReport.module.css";
import api from "../../../api/axiosInstance";

const ALL_CATEGORIES_OPTION = { value: "ALL", label: "All Categories" };

const asArray = (res) => {
  const d = res?.data;
  if (Array.isArray(d)) return d;
  if (Array.isArray(d?.data)) return d.data;
  if (Array.isArray(d?.content)) return d.content;
  return [];
};

const itemId = (item) =>
  item?.value ?? item?.id ?? item?.projectId ?? item?.contractId ?? "";

const itemLabel = (item) =>
  item?.label ??
  item?.name ??
  item?.projectName ??
  item?.contractName ??
  item?.contractShortName ??
  String(itemId(item));

const normalizeOptions = (items) =>
  items
    .map((item) => ({
      value: String(item?.value ?? item?.id ?? item?.projectId ?? item?.contractId ?? ""),
      label: String(
        item?.label ??
          item?.name ??
          item?.projectName ??
          item?.contractName ??
          item?.contractShortName ??
          item?.value ??
          ""
      ),
    }))
    .filter((item) => item.value !== "");

export default function RFISummaryReport() {
  const [projects, setProjects] = useState([]);
  const [contracts, setContracts] = useState([]);
  const [categories, setCategories] = useState([]);

  const [projectId, setProjectId] = useState("");
  const [contractId, setContractId] = useState("");
  const [category, setCategory] = useState("");

  const [loadingProjects, setLoadingProjects] = useState(false);
  const [loadingContracts, setLoadingContracts] = useState(false);
  const [loadingCategories, setLoadingCategories] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Projects are restricted by the backend to projects that have RFIs in rfi_data.
  useEffect(() => {
    let active = true;

    const fetchProjects = async () => {
      setLoadingProjects(true);
      setError("");

      try {
        const res = await api.get("/api/rfi-summary/projects");
        if (active) setProjects(normalizeOptions(asArray(res)));
      } catch (e) {
        if (active) {
          setError(e?.response?.data?.message || "Unable to load projects.");
        }
      } finally {
        if (active) setLoadingProjects(false);
      }
    };

    fetchProjects();
    return () => {
      active = false;
    };
  }, []);

  // Contracts depend on the selected project.
  useEffect(() => {
    let active = true;

    setContracts([]);
    setContractId("");
    setCategories([]);
    setCategory("");

    if (!projectId) {
      setLoadingContracts(false);
      return () => {
        active = false;
      };
    }

    const fetchContracts = async () => {
      setLoadingContracts(true);
      setError("");

      try {
        const res = await api.get("/api/rfi-summary/contracts", {
          params: { projectId },
        });
        if (active) setContracts(normalizeOptions(asArray(res)));
      } catch (e) {
        if (active) {
          setError(e?.response?.data?.message || "Unable to load contracts.");
        }
      } finally {
        if (active) setLoadingContracts(false);
      }
    };

    fetchContracts();
    return () => {
      active = false;
    };
  }, [projectId]);

  // Categories depend on both the selected project and contract.
  useEffect(() => {
    let active = true;

    setCategories([]);
    setCategory("");

    if (!projectId || !contractId) {
      setLoadingCategories(false);
      return () => {
        active = false;
      };
    }

    const fetchCategories = async () => {
      setLoadingCategories(true);
      setError("");

      try {
        const res = await api.get("/api/rfi-summary/categories", {
          params: { projectId, contractId },
        });

        if (active) {
          const loadedCategories = normalizeOptions(asArray(res)).filter(
            (item) => item.value.toUpperCase() !== "ALL"
          );

          setCategories(loadedCategories);

          // "All Categories" is meaningful only when at least two categories exist.
          if (loadedCategories.length >= 2) {
            setCategory(ALL_CATEGORIES_OPTION.value);
          } else if (loadedCategories.length === 1) {
            setCategory(loadedCategories[0].value);
          } else {
            setCategory("");
          }
        }
      } catch (e) {
        if (active) {
          setError(
            e?.response?.data?.message ||
              "Unable to load categories for the selected project and contract."
          );
        }
      } finally {
        if (active) setLoadingCategories(false);
      }
    };

    fetchCategories();
    return () => {
      active = false;
    };
  }, [projectId, contractId]);

  const handleProjectChange = (event) => {
    setProjectId(event.target.value);
    setContractId("");
    setContracts([]);
    setCategories([]);
    setCategory("");
    setError("");
    setSuccess("");
  };

  const handleContractChange = (event) => {
    setContractId(event.target.value);
    setCategories([]);
    setCategory("");
    setError("");
    setSuccess("");
  };

  const downloadExcel = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (!projectId || !contractId) {
      setError("Please select both a project and a contract.");
      return;
    }

    if (categories.length === 0 || !category) {
      setError("No RFI categories are available for the selected project and contract.");
      return;
    }

    setDownloading(true);

    try {
      const res = await api.get("/api/rfi-summary/report/excel", {
        params: { projectId, contractId, rfiCategory: category === "ALL" ? null : category },
        responseType: "blob",
      });

      const blob = new Blob([res.data], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });
      const disposition = res.headers?.["content-disposition"] || "";
      const match = disposition.match(/filename\*?=(?:UTF-8''|")?([^";]+)/i);
      const filename = match
        ? decodeURIComponent(match[1].replace(/"/g, "").trim())
        : `RFI_Summary_${category}_${new Date().toISOString().slice(0, 10)}.xlsx`;

      const url = window.URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = filename;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.URL.revokeObjectURL(url);
      setSuccess("Excel report downloaded successfully.");
    } catch (e) {
      let message =
        e?.response?.data?.message || "Unable to download the Excel report.";

      try {
        if (e?.response?.data instanceof Blob) {
          const parsed = JSON.parse(await e.response.data.text());
          message = parsed?.message || parsed?.error || message;
        }
      } catch (_) {
        // Keep the original error message if the response is not JSON.
      }

      setError(message);
    } finally {
      setDownloading(false);
    }
  };

  const showAllCategories = categories.length >= 2;
  const categoryCountLabel =
    !projectId || !contractId
      ? "RFI Category"
      : loadingCategories
        ? "RFI Category (loading...)"
        : `RFI Category (${categories.length} available)`;

  return (
    <main className={styles["rfi-summary-page"]}>
      <header className={styles["rfi-summary-header"]}>
        <h2>RFI Summary Report</h2>
        <p>
          Select a project, contract, and available RFI category to download the
          Excel report.
        </p>
      </header>

      <form className={styles["rfi-summary-card"]} onSubmit={downloadExcel}>
        <div className={styles["rfi-summary-fields"]}>
          <div className={styles["rfi-summary-field"]}>
            <label htmlFor="rfi-summary-project">
              Project ({projects.length} available)
            </label>
            <select
              id="rfi-summary-project"
              value={projectId}
              onChange={handleProjectChange}
              disabled={loadingProjects || downloading}
              required
            >
              <option value="">
                {loadingProjects ? "Loading projects..." : "Select project"}
              </option>
              {projects.map((project, index) => (
                <option key={itemId(project) || index} value={itemId(project)}>
                  {itemLabel(project)}
                </option>
              ))}
            </select>
          </div>

          <div className={styles["rfi-summary-field"]}>
            <label htmlFor="rfi-summary-contract">
              {!projectId
                ? "Contract"
                : loadingContracts
                  ? "Contract (loading...)"
                  : `Contract (${contracts.length} available)`}
            </label>
            <select
              id="rfi-summary-contract"
              value={contractId}
              onChange={handleContractChange}
              disabled={!projectId || loadingContracts || downloading}
              required
            >
              <option value="">
                {!projectId
                  ? "Select a project first"
                  : loadingContracts
                    ? "Loading contracts..."
                    : contracts.length === 0
                      ? "No contracts available"
                      : "Select contract"}
              </option>
              {contracts.map((contract, index) => (
                <option
                  key={itemId(contract) || index}
                  value={itemId(contract)}
                >
                  {itemLabel(contract)}
                </option>
              ))}
            </select>
          </div>

          <div className={styles["rfi-summary-field"]}>
            <label htmlFor="rfi-summary-category">{categoryCountLabel}</label>
            <select
              id="rfi-summary-category"
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              disabled={
                !projectId ||
                !contractId ||
                loadingCategories ||
                categories.length === 0 ||
                downloading
              }
              required
            >
              <option value="">
                {!projectId || !contractId
                  ? "Select a project and contract first"
                  : loadingCategories
                    ? "Loading categories..."
                    : categories.length === 0
                      ? "No categories available"
                      : "Select category"}
              </option>
              {showAllCategories && (
                <option value={ALL_CATEGORIES_OPTION.value}>
                  {ALL_CATEGORIES_OPTION.label}
                </option>
              )}
              {categories.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
            {projectId && contractId && !loadingCategories && categories.length === 1 && (
              <span className={styles["rfi-summary-hint"]}>
                Only one category is available, so All Categories is not needed.
              </span>
            )}
          </div>
        </div>

        <div className={styles["rfi-summary-actions"]}>
          <button
            type="submit"
            className={styles["rfi-summary-download"]}
            disabled={
              downloading ||
              loadingProjects ||
              loadingContracts ||
              loadingCategories ||
              !projectId ||
              !contractId ||
              categories.length === 0 ||
              !category
            }
          >
            {downloading ? "Generating Excel..." : "Download Excel"}
          </button>
        </div>

        {error && (
          <div className={`${styles["rfi-summary-alert"]} ${styles.error}`} role="alert">
            {error}
          </div>
        )}
        {success && (
          <div className={`${styles["rfi-summary-alert"]} ${styles.success}`} role="status">
            {success}
          </div>
        )}
      </form>
    </main>
  );
}
