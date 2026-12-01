import React, { useState, useEffect, useRef } from "react";
import api from "../../../../api/axiosInstance";
import { API_BASE_URL } from "../../../../config";
import styles from "./BulkUpload.module.css";


const FIELD_MAP = [
  { key: "fileName",      label: "File Name",      type: "text"     },
  { key: "fileNumber",    label: "File Number",    type: "text"     },
  { key: "revisionNo",    label: "Revision No",    type: "text"     },
  { key: "revisionDate",  label: "Revision Date",  type: "date"     },
  { key: "projectName",   label: "Project Name",   type: "dropdown" },
  { key: "contractName",  label: "Contract Name",  type: "dropdown" },
  { key: "folder",        label: "Folder",         type: "dropdown" },
  { key: "subFolder",     label: "Sub-Folder",     type: "dropdown" },
  { key: "department",    label: "Department",     type: "dropdown" },
  { key: "currentStatus", label: "Current Status", type: "dropdown" },
  { key: "uploadDocument",label: "Upload Document",type: "text"     },
];

const DROPDOWN_FIELDS = ["Project Name", "Contract Name", "Folder", "Sub-Folder", "Department", "Current Status"];
// ─── Maps frontend camelCase key → exact backend DTO field name ───────────────
const KEY_MAP = {
  fileName:       "filename",
  fileNumber:     "filenumber",
  revisionNo:     "revisionno",
  revisionDate:   "revisiondate",
  uploadDocument: "uploaddocument",
  projectName:    "projectname",
  contractName:   "contractname",
  folder:         "folder",
  subFolder:      "subfolder",
  department:     "department",
  currentStatus:  "currentstatus",
};

// ─── Fields that must be sent as Long (number) to the backend ─────────────────
const LONG_FIELDS = ["folder", "subfolder", "department", "currentstatus"];

export default function BulkUpload() {
  // Files
  const [excelFile, setExcelFile] = useState(null);
  const [zipFile, setZipFile] = useState(null);
  const metadataInputRef = useRef(null);
  const zipInputRef = useRef(null);

  // Upload flow state
  const [uploadId, setUploadId] = useState(null);
  const [metaSaved, setMetaSaved] = useState(false);

  // Preview modal
  const [showPreview, setShowPreview] = useState(false);
  const [previewRows, setPreviewRows] = useState([]);

  // Dropdown options
  const [projects, setProjects] = useState([]);
  const [contracts, setContracts] = useState([]);
  const [folders, setFolders] = useState([]);
  const [subFolderMap, setSubFolderMap] = useState({});
  const [departments, setDepartments] = useState([]);
  const [statuses, setStatuses] = useState([]);

  // Loading
  const [loading, setLoading] = useState(false);
  const [loadingMsg, setLoadingMsg] = useState("Uploading...");

  useEffect(() => {
    checkExistingUpload();
    fetchDropdownOptions();
  }, []);

  // ── On mount: check if metadata already saved ──
  const checkExistingUpload = async () => {
    try {
      const res = await api.get("/api/bulk/metadata/get");
      if (res.data) {
        setUploadId(res.data);
        setMetaSaved(true);
      }
    } catch (_) {}
  };

  const fetchDropdownOptions = async () => {
    try {
      const [proj, cont, fold, dept, stat] = await Promise.all([
        api.get("/projects/get-project-name"),
        api.get("/contract/get-contract-name"),
        api.get("/api/folders/get"),
        api.get("/api/departments/get"),
        api.get("/api/statuses/get"),
      ]);
      setProjects(proj.data || []);
      setContracts(cont.data || []);
      setFolders(fold.data || []);
      setDepartments(dept.data || []);
      setStatuses(stat.data || []);
    } catch (err) {
      console.error("Failed to load dropdown options:", err);
    }
  };

  const fetchSubFolders = async (folderId) => {
    if (!folderId || subFolderMap[folderId]) return;
    try {
      const res = await api.get(`/api/subfolders/${folderId}`);
      setSubFolderMap((prev) => ({ ...prev, [folderId]: res.data || [] }));
    } catch (err) {
      console.error("Failed to load subfolders:", err);
    }
  };

  const parseApiResponse = (raw) => {
    if (!Array.isArray(raw) || raw.length === 0) return [];

    return raw.map((rowObj) => {
      return FIELD_MAP.map(({ label }) => {
        const fieldData = rowObj[label];
        return {
          [label]: {
            value: fieldData?.value ?? "",
            errorMessage: fieldData?.errorMessage ?? "",
          },
        };
      });
    });
  };

  // ── Download Template ───────────────────────────────────────────────────────
  const handleDownloadTemplate = (e) => {
    e.preventDefault();
	window.open(`${API_BASE_URL}/templates/bulk_upload_sample.xlsx`, "_blank");
  };

  // ── Upload Metadata click ──────────────────────────────────────────────────
  const handleUploadMetadataClick = (e) => {
    e.preventDefault();
    if (metaSaved) return;
    metadataInputRef.current?.click();
  };

  const handleMetadataFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const ext = file.name.split(".").pop().toLowerCase();
    if (ext !== "xlsx" && ext !== "xls") {
      alert("Only Excel files (.xlsx, .xls) are allowed for metadata.");
      return;
    }
    setExcelFile(file);
    setPreviewRows([]);
  };

  // ── Upload ZIP click ───────────────────────────────────────────────────────
  const handleUploadZipClick = (e) => {
    e.preventDefault();
    zipInputRef.current?.click();
  };

  const handleZipFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const ext = file.name.split(".").pop().toLowerCase();
    if (ext !== "zip") {
      alert("Only ZIP files are allowed.");
      return;
    }
    setZipFile(file);
  };

  // ── Preview Metadata ───────────────────────────────────────────────────────
  const handlePreview = async (e) => {
    e.preventDefault();
    if (!excelFile) { alert("Please upload a metadata file before preview."); return; }

    try {
      setLoadingMsg("Uploading...");
      setLoading(true);

      const fd = new FormData();
      fd.append("file", excelFile);
      const res = await api.post("/api/bulk/metadata/upload", fd);

      console.log("RAW API RESPONSE:", JSON.stringify(res.data, null, 2));

      const parsed = parseApiResponse(res.data);
      setPreviewRows(parsed);

      // Pre-fetch subfolders for any folder already present in data
      parsed.forEach((row) => {
        const folderField = row.find((f) => Object.keys(f)[0] === "Folder");
        if (folderField) {
          const folderVal = folderField["Folder"].value;
          const matched = folders.find(
            (f) => f.name === folderVal || String(f.id) === String(folderVal)
          );
          if (matched) fetchSubFolders(matched.id);
        }
      });

      setShowPreview(true);
    } catch (err) {
      console.error(err);
      alert("Upload failed: " + (err?.response?.data || err.message));
    } finally {
      setLoading(false);
    }
  };

  // ── Field change in preview table ─────────────────────────────────────────
  const handleFieldChange = (rowIndex, fieldLabel, newValue) => {
    setPreviewRows((prev) =>
      prev.map((row, i) =>
        i !== rowIndex
          ? row
          : row.map((field) => {
              const key = Object.keys(field)[0];
              if (key !== fieldLabel) return field;
              return { [key]: { ...field[key], value: newValue, errorMessage: "" } };
            })
      )
    );

    if (fieldLabel === "Folder") {
      // Reset sub-folder and fetch new options
      setPreviewRows((prev) =>
        prev.map((row, i) =>
          i !== rowIndex
            ? row
            : row.map((field) => {
                const key = Object.keys(field)[0];
                if (key !== "Sub-Folder") return field;
                return { [key]: { ...field[key], value: "" } };
              })
        )
      );
      fetchSubFolders(newValue);
    }
  };

  // ── Save Metadata ──────────────────────────────────────────────────────────
  const handleSaveMetadata = async () => {
    // Validate — no empty required fields, no errors
    let isValid = true;
    previewRows.forEach((row) => {
      row.forEach((field) => {
        const key = Object.keys(field)[0];
        const { value, errorMessage } = field[key];
        if (!value || (errorMessage && errorMessage.trim() !== "")) {
          isValid = false;
        }
      });
    });
    if (!isValid) {
      alert("Errors in Uploaded Metadata, click on preview to review.");
      return;
    }

    // Build payload using FIELD_MAP to get correct API key
    const inputRows = previewRows.map((row) => {
      const map = {};
      row.forEach((field) => {
        const label = Object.keys(field)[0];
        const fieldDef = FIELD_MAP.find((f) => f.label === label);
        if (fieldDef) {
          const apiKey = KEY_MAP[fieldDef.key] ?? fieldDef.key;
          // Send Long fields as numbers, everything else as string
          map[apiKey] = LONG_FIELDS.includes(apiKey)
            ? Number(field[label].value) || null
            : field[label].value;
        }
      });
      return map;
    });

    try {
      setLoadingMsg("Saving...");
      setLoading(true);
      const res = await api.post("/api/bulk/metadata/save", inputRows);
      setUploadId(res.data);
      setMetaSaved(true);
      setShowPreview(false);
      alert("Metadata saved successfully!");
    } catch (err) {
      console.error(err);
      alert("Error saving metadata: " + (err?.response?.data || err.message));
    } finally {
      setLoading(false);
    }
  };

  // ── Upload ZIP + Save ──────────────────────────────────────────────────────
  const handleSave = async () => {
    if (!uploadId) {
      alert("Please save the metadata before clicking on save.");
      return;
    }
    if (!zipFile) {
      alert("Please upload a ZIP file.");
      return;
    }

    try {
      setLoadingMsg("Uploading...");
      setLoading(true);

      const fd = new FormData();
      fd.append("file", zipFile);

      const res = await api.post(
        `${API_BASE_URL}/api/bulk/zipfile/save/${uploadId}`,
        fd
      );

      if (res.data) {
        alert(res.data);
        return;
      }

      // Reset on success
      setExcelFile(null);
      setZipFile(null);
      setUploadId(null);
      setMetaSaved(false);
      setPreviewRows([]);
      alert("Processing bulk upload...");
    } catch (err) {
      console.error(err);
      alert("Upload failed: " + (err?.response?.data || err.message));
    } finally {
      setLoading(false);
    }
  };

  // ── Render a single preview table cell ────────────────────────────────────
  const renderCell = (rowIndex, field) => {
    const fieldLabel = Object.keys(field)[0];
    const { value, errorMessage } = field[fieldLabel];
    const hasError = errorMessage && errorMessage.trim() !== "";
    const isValid = value && !hasError;

    const inputClass = [
      styles.cellInput,
      hasError ? styles.inputError : "",
      isValid ? styles.inputValid : "",
    ]
      .filter(Boolean)
      .join(" ");

    if (DROPDOWN_FIELDS.includes(fieldLabel)) {
      let options = [];
      if (fieldLabel === "Project Name")       options = projects;
      else if (fieldLabel === "Contract Name") options = contracts;
      else if (fieldLabel === "Folder")        options = folders;
      else if (fieldLabel === "Department")    options = departments;
      else if (fieldLabel === "Current Status") options = statuses;
      else if (fieldLabel === "Sub-Folder") {
        const folderField = previewRows[rowIndex]?.find(
          (f) => Object.keys(f)[0] === "Folder"
        );
        const folderId = folderField?.["Folder"]?.value;
        options = subFolderMap[folderId] || [];
      }

      return (
        <td key={fieldLabel} className={styles.previewTd}>
          <select
            className={inputClass}
            value={value || ""}
            onChange={(e) => handleFieldChange(rowIndex, fieldLabel, e.target.value)}
          >
            <option value="">--Select--</option>
            {options.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.name}
              </option>
            ))}
          </select>
          {hasError && (
            <div className={styles.errorMsg}>{errorMessage}</div>
          )}
        </td>
      );
    }

    if (fieldLabel === "Revision Date") {
      return (
        <td key={fieldLabel} className={styles.previewTd}>
          <input
            type="date"
            className={inputClass}
            value={value || ""}
            onChange={(e) => handleFieldChange(rowIndex, fieldLabel, e.target.value)}
          />
          {hasError && (
            <div className={styles.errorMsg}>{errorMessage}</div>
          )}
        </td>
      );
    }

    return (
      <td key={fieldLabel} className={styles.previewTd}>
        <input
          type="text"
          className={inputClass}
          value={value || ""}
          onChange={(e) => handleFieldChange(rowIndex, fieldLabel, e.target.value)}
        />
        {hasError && (
          <div className={styles.errorMsg}>{errorMessage}</div>
        )}
      </td>
    );
  };

  const headers = FIELD_MAP.map((f) => f.label);

  return (
    <>
      {/* ── Loader overlay ── */}
      {loading && (
        <div className={styles.loader}>
          <div className={styles.spinner}></div>
          {loadingMsg}
        </div>
      )}

      {/* ── Bulk Upload UI ── */}
      <div className={styles.bulkContainer}>

        {/* Metadata saved message */}
        {metaSaved && (
          <div className={styles.savedBanner}>
            Metadata Saved. Please Upload zip file.
          </div>
        )}

        {/* Links */}
        <div className={styles.bulkLinks}>
          <button className={styles.bulkLink} onClick={handleDownloadTemplate}>
            Download Excel Template
          </button>

          <button
            className={`${styles.bulkLink} ${metaSaved ? styles.disabled : ""}`}
            onClick={handleUploadMetadataClick}
            disabled={metaSaved}
          >
            Upload Metadata
          </button>

          <button className={styles.bulkLink} onClick={handleUploadZipClick}>
            Upload Zip File
          </button>
        </div>

        {/* Hidden file inputs */}
        <input
          ref={metadataInputRef}
          type="file"
          accept=".xlsx,.xls"
          style={{ display: "none" }}
          onChange={handleMetadataFileChange}
        />
        <input
          ref={zipInputRef}
          type="file"
          accept=".zip"
          style={{ display: "none" }}
          onChange={handleZipFileChange}
        />

        {/* Upload status section */}
        {(excelFile || zipFile) && (
          <div className={styles.uploadStatusSection}>
            {excelFile && (
              <div className={styles.uploadStatusItem}>
                <div className={styles.statusLabel}>Metadata File:</div>
                <div className={styles.statusFilename}>{excelFile.name}</div>
                <button
                  className={styles.removeFileBtn}
                  onClick={() => { setExcelFile(null); setPreviewRows([]); }}
                >
                  ✕
                </button>
              </div>
            )}
            {zipFile && (
              <div className={styles.uploadStatusItem}>
                <div className={styles.statusLabel}>ZIP File:</div>
                <div className={styles.statusFilename}>{zipFile.name}</div>
                <button
                  className={styles.removeFileBtn}
                  onClick={() => setZipFile(null)}
                >
                  ✕
                </button>
              </div>
            )}
          </div>
        )}
     {/* Action buttons */}
        <div style={{ textAlign: "center", margin: "20px 0", display: "flex", justifyContent: "center", gap: "10px" }}>

          {/* Preview Metadata button */}
          <button
            type="button"
            onClick={handlePreview}
            disabled={!excelFile || metaSaved}
            style={{
              padding: "8px 20px",
              backgroundColor: !excelFile || metaSaved ? "#aaa" : "#4f7ec3",
              color: "white",
              border: "none",
              borderRadius: "4px",
              cursor: !excelFile || metaSaved ? "not-allowed" : "pointer",
              fontSize: "11px",
            }}
          >
            Preview Metadata
          </button>

          {/* Save (ZIP upload) button */}
          <button
            type="button"
            onClick={handleSave}
            disabled={!metaSaved || !zipFile}
            style={{
              padding: "8px 20px",
              backgroundColor: !metaSaved || !zipFile ? "#aaa" : "#4f7ec3",
              color: "white",
              border: "none",
              borderRadius: "4px",
              cursor: !metaSaved || !zipFile ? "not-allowed" : "pointer",
              fontSize: "11px",
            }}
          >
            Save
          </button>

        </div>

      </div>

      {/* ── Preview Metadata Modal ── */}
      {showPreview && (
        <div className={styles.overlay}>
          <div className={styles.previewModal}>

            {/* Header */}
            <div className={styles.previewHeader}>Preview Metadata</div>

            {/* Body */}
            <div className={styles.previewBody}>
              {previewRows.length === 0 ? (
                <p style={{ fontFamily: "verdana", fontSize: 12, color: "#666" }}>
                  No data to display.
                </p>
              ) : (
                <div className={styles.tableWrapper}>
                  <table className={styles.previewTable} id="metadataTable" border="1">
                    <thead>
                      <tr>
                        {headers.map((h) => (
                          <th key={h} className={styles.previewTh}>
                            {h}*
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {previewRows.map((row, rowIndex) => (
                        <tr key={rowIndex} className={styles.previewTr}>
                          {row.map((field) => renderCell(rowIndex, field))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Footer buttons */}
            <div className={styles.previewFooter}>
              <button
                type="button"
                onClick={handleSaveMetadata}
                style={{
                  padding: "8px 20px",
                  backgroundColor: "#4f7ec3",
                  color: "white",
                  border: "none",
                  borderRadius: "4px",
                  cursor: "pointer",
                  fontSize: "11px",
                  marginLeft: "10px",
                }}
              >
                Save
              </button>
              <button
                type="button"
                onClick={() => setShowPreview(false)}
                style={{
                  padding: "8px 20px",
                  backgroundColor: "#ccc",
                  color: "#000",
                  border: "none",
                  borderRadius: "4px",
                  cursor: "pointer",
                  fontSize: "11px",
                  marginLeft: "10px",
                }}
              >
                Cancel
              </button>
            </div>

          </div>
        </div>
      )}
    </>
  );
}