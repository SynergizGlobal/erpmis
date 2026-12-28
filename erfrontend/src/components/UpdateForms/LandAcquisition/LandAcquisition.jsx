import React, { useContext, useState, useEffect } from "react";
import { RefreshContext } from "../../../context/RefreshContext";
import Select from "react-select";
import { CirclePlus, Download } from "lucide-react";
import { LuCloudDownload, LuUpload, LuDownload } from "react-icons/lu";
import api from "../../../api/axiosInstance";
import { Outlet, useNavigate, useLocation } from "react-router-dom";
import styles from "./LandAcquisition.module.css";
import { API_BASE_URL } from "../../../config";

import { FaSearch } from 'react-icons/fa';
import { MdEditNote } from 'react-icons/md';

export default function LandAcquisition() {
  const location = useLocation();
  const navigate = useNavigate();
  const { refresh } = useContext(RefreshContext);

  // Filters — new order/set: project, type of land, sub category, village
  const [project, setProject] = useState(null);
  const [typeOfLand, setTypeOfLand] = useState(null);
  const [subCategory, setSubCategory] = useState(null);
  const [village, setVillage] = useState(null);

  const [projectOptions, setProjectOptions] = useState([]);
  const [typeOptions, setTypeOptions] = useState([]);
  const [subOptions, setSubOptions] = useState([]);
  const [villageOptions, setVillageOptions] = useState([]);

  // Data and pagination
  const [data, setData] = useState([]);
  const [totalRows, setTotalRows] = useState(0);
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const [loading, setLoading] = useState(false);
  const [exportLoader, setExportLoader] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);

  const [search, setSearch] = useState("");
  const [messageModal, setMessageModal] = useState({ show: false, type: "", text: "" });

  // ✅ Open / Close modal
  const openModal = () => setShowModal(true);
  const closeModal = () => {
    setShowModal(false);
    setSelectedFile(null);
  };

  // ✅ Handle file selection

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];

    if (!file) {
      setSelectedFile(null);
      return;
    }

    const isExcelFile =
      file.name.toLowerCase().endsWith(".xlsx") ||
      file.name.toLowerCase().endsWith(".xls");

    if (!isExcelFile) {
      setSelectedFile(null);
      e.target.value = "";
      showMessage("error", "Please select an Excel file (.xlsx or .xls).");
      return;
    }

    setSelectedFile(file);
  };


  const cleanBackendMessage = (raw) => {
    // Strip HTML and decode entities
    let msg = raw
      .replace(/<[^>]*>/g, "")
      .replace(/&nbsp;/g, " ")
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/\s+/g, " ")
      .replace(/\s*Example:.*$/i, ".")
      .trim();

    // Extract row number
    const rowMatch = msg.match(/row[:\s\[]+(\d+)/i);
    const row = rowMatch ? `Row ${rowMatch[1]}` : null;

    // ✅ Catch Java null exceptions → friendly field name
    if (/getLa_land_status_fk.*null|land_status.*null/i.test(msg))
      return `${row}: Land Status is empty. Please fill it in.`;
    if (/getType_of_land.*null|type_of_land.*null/i.test(msg))
      return `${row}: Type of Land is empty. Please fill it in.`;
    if (/getSub_category.*null|sub_category.*null/i.test(msg))
      return `${row}: Sub Category is empty. Please fill it in.`;
    if (/getVillage.*null|village.*null/i.test(msg))
      return `${row}: Village is empty. Please fill it in.`;
    if (/compareTo.*null|\.get.*\(\).*is null/i.test(msg) && row)
      return `${row}: A required field is empty. Please check all columns in this row.`;

    // Otherwise show the backend message as-is (already well written)
    return msg;
  };

  const showMessage = (type, text) => setMessageModal({ show: true, type, text });

  // ✅ Submit upload form

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!selectedFile) {
      showMessage("error", "Please select an Excel file first.");
      return;
    }

    const formData = new FormData();
    formData.append("laUploadFile", selectedFile);

    try {
      setLoading(true);

      const res = await api.post(
        `${API_BASE_URL}/land-acquisition/upload-la`,
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
          withCredentials: true,
        }
      );

      const responseData = res.data || {};

      if (responseData.error) {
        showMessage(
          "error",
          cleanBackendMessage(responseData.error)
        );
        return;
      }

      if (responseData.success) {
        if (responseData.success.trim() === "No records found.") {
          showMessage(
            "warning",
            "No records were processed. Check the workbook sheets and data rows."
          );
          return;
        }

        // Close upload dialog after successful processing.
        closeModal();

        // Refresh the table and filter options.
        await Promise.all([
          fetchData(
            1,
            perPage,
            project,
            typeOfLand,
            subCategory,
            village,
            search
          ),
          fetchFilters(project, typeOfLand, subCategory, village),
        ]);

        showMessage("success", responseData.success);
      } else {
        showMessage(
          "error",
          "The server did not return an upload result. Please try again."
        );
      }
    } catch (err) {
      console.error("Land Acquisition upload failed:", err);

      const backendError = err.response?.data?.error;

      showMessage(
        "error",
        backendError
          ? cleanBackendMessage(backendError)
          : "Upload failed. Check the backend logs and browser console for details."
      );
    } finally {
      setLoading(false);
    }
  };


  // Filters linking
  // NOTE: assumes the LandAcquisition model field for project filtering is
  // "project_id_fk" (matching the field used elsewhere in the backend for
  // project). If the getProjectsList response / model field is named
  // differently, update this key (and the fetchFilters/fetchData/exportLA
  // params below) to match.
  const filterParams = {
    project_id_fk: project?.value || "",
    type_of_land: typeOfLand?.value || "",
    sub_category_of_land: subCategory?.value || "",
    village: village?.value || "",
  };

  //  Fetch filter options

  const fetchFilters = async (
    currentProject = project,
    currentType = typeOfLand,
    currentSub = subCategory,
    currentVillage = village
  ) => {
    try {
      const params = {
        project_id_fk: currentProject?.value || "",
        type_of_land: currentType?.value || "",
        sub_category_of_land: currentSub?.value || "",
        village: currentVillage?.value || "",
      };

      const calls = {};

      // Guard: only refetch a dropdown if it has no active selection
      // This prevents wiping the user's chosen value
      if (!params.project_id_fk) {
        calls.project = api.post(
          `${API_BASE_URL}/land-acquisition/form/ajax/getProjectsList`,
          params, { withCredentials: true }
        );
      }

      if (!params.type_of_land) {
        calls.type = api.post(
          `${API_BASE_URL}/land-acquisition/ajax/getTypesOfLandsFilterListInLandAcquisition`,
          params, { withCredentials: true }
        );
      }

      if (!params.sub_category_of_land) {
        calls.sub = api.post(
          `${API_BASE_URL}/land-acquisition/ajax/getSubCategoryFilterListInLandAcquisition`,
          params, { withCredentials: true }
        );
      }

      if (!params.village) {
        calls.village = api.post(
          `${API_BASE_URL}/land-acquisition/ajax/getVillagesFilterListInLandAcquisition`,
          params, { withCredentials: true }
        );
      }

      // Fire only the calls that passed the guard
      const keys = Object.keys(calls);
      const results = await Promise.all(Object.values(calls));
      const resolved = Object.fromEntries(keys.map((k, i) => [k, results[i]]));

      if (resolved.project) {
        setProjectOptions(
          resolved.project.data.map((p) => ({ label: p.project_name, value: p.project_id }))
        );
      }
      if (resolved.type) {
        setTypeOptions(
          resolved.type.data.map((t) => ({ label: t.type_of_land, value: t.type_of_land }))
        );
      }
      if (resolved.sub) {
        setSubOptions(
          resolved.sub.data.map((s) => ({ label: s.sub_category_of_land, value: s.sub_category_of_land }))
        );
      }
      if (resolved.village) {
        setVillageOptions(
          resolved.village.data.map((v) => ({ label: v.village, value: v.village }))
        );
      }
    } catch (err) {
      console.error("Error fetching filters:", err);
    }
  };

  const fetchData = async (
    pageNum = page,
    length = perPage,
    currentProject = project,
    currentType = typeOfLand,
    currentSub = subCategory,
    currentVillage = village,
    currentSearch = search
  ) => {
    setLoading(true);
    try {
      const params = {
        project_id_fk: currentProject?.value || "",
        type_of_land: currentType?.value || "",
        sub_category_of_land: currentSub?.value || "",
        village: currentVillage?.value || "",
      };

      const res = await api.post(
        // FIX: sSearch is now URL-encoded — an un-encoded search term with
        // spaces/special characters (e.g. a project name) was silently
        // breaking the query string, which is why search looked "broken".
        `${API_BASE_URL}/land-acquisition/ajax/get-land-acquisition?iDisplayStart=${(pageNum - 1) * length}&iDisplayLength=${length}&sSearch=${encodeURIComponent(currentSearch || "")}`,
        params,
        { withCredentials: true }
      );

      setData(res.data.aaData || []);
      setTotalRows(res.data.iTotalRecords || 0);
    } catch (err) {
      console.error("Error fetching table data:", err);
    } finally {
      setLoading(false);
    }
  };


  useEffect(() => {
    fetchFilters(null, null, null, null);
    fetchData(1, perPage, null, null, null, null, "");
  }, []);


  useEffect(() => {
    fetchFilters(project, typeOfLand, subCategory, village);
    fetchData(1, perPage, project, typeOfLand, subCategory, village, search);
  }, [project, typeOfLand, subCategory, village]);


  // Debounced search — fires 400ms after typing pauses, no length restriction
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchData(1, perPage, project, typeOfLand, subCategory, village, search);
    }, 400);
    return () => clearTimeout(timer);
  }, [search]);

  // Pagination stays separate — no debounce needed
  useEffect(() => {
    fetchData(page, perPage, project, typeOfLand, subCategory, village, search);
  }, [page, perPage]);

  useEffect(() => {
    if (typeOfLand === null) return;
    setSubCategory(null);
  }, [typeOfLand]);


  useEffect(() => {
    fetchFilters(project, typeOfLand, subCategory, village);
    fetchData(page, perPage, project, typeOfLand, subCategory, village, search);
  }, [refresh, location]);



  const clearFilters = () => {
    setProject(null);
    setTypeOfLand(null);
    setSubCategory(null);
    setVillage(null);
    setSearch("");
    setPage(1);

    fetchFilters(null, null, null, null);
    fetchData(1, perPage, null, null, null, null, "");
  };
  const handleAdd = () => navigate("landacquisitionform");
  const isFormPage = location.pathname.endsWith("/landacquisitionform");

  const totalPages = Math.ceil(totalRows / perPage);

  // another storgae file Download code

  // Replace handleSampleDownload with this:
  const handleDownloadTemplate = async () => {
    try {
      const res = await api.get(
        `${API_BASE_URL}/land-acquisition/download-la-template`,
        { responseType: "blob", withCredentials: true }
      );
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", "Land_Acquisition_Template.xlsx");
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Template download failed:", err);
      showMessage("error", "Failed to download template. Please try again.");
    }
  };

  // data export function

  const exportLA = async () => {
    try {
      setLoading(true);
      setExportLoader(true);

      const params = {
        project_id_fk: project?.value || "",
        village: village?.value || "",
        type_of_land: typeOfLand?.value || "",
        sub_category_of_land: subCategory?.value || "",
        searchStr: search || "",
      };

      const res = await api.post(
        `${API_BASE_URL}/land-acquisition/export-land`,
        new URLSearchParams(params), // sends as application/x-www-form-urlencoded, matches @ModelAttribute binding
        {
          withCredentials: true,
          responseType: "blob",
          validateStatus: (status) => status === 200 || status === 204, // don't throw on 204
        }
      );

      if (res.status === 204 || !res.data || res.data.size === 0) {
        showMessage("warning", "No records found to export for the current filters.");
        return;
      }

      // Extract filename from Content-Disposition if present, else fall back
      const disposition = res.headers["content-disposition"];
      let fileName = "Land_Acquisition_Export.xlsx";
      if (disposition) {
        const match = disposition.match(/filename="?([^"]+)"?/);
        if (match && match[1]) fileName = match[1];
      }

      const blob = new Blob([res.data], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", fileName);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Export error:", err);
      showMessage("error", "Export failed. Please try again.");
    } finally {
      setLoading(false);
      setExportLoader(false);
    }
  };

  return (
    <div className={styles.container}>
      {/* Page Heading */}
      {!isFormPage && (
        <div className="pageHeading">
          <h2>Land Acquisition</h2>
          <div className="rightBtns">
            <button className="btn btn-primary" onClick={handleDownloadTemplate}>
              <LuDownload size={16} /> Download Template
            </button>
            <button className="btn btn-primary" onClick={openModal}>
              <LuUpload size={16} /> Upload
            </button>
            <button className="btn btn-primary" onClick={handleAdd}>
              <CirclePlus size={16} /> Add
            </button>
            <button
              className="btn btn-primary"
              onClick={exportLA}
              disabled={exportLoader}
            >
              <LuCloudDownload size={16} />{exportLoader ? 'Exporting...' : 'Export'}
            </button>
          </div>
        </div>
      )}

      {/* Filters */}
      {!isFormPage && (
        <>
          <div className="innerPage">
            {/* export hidden form */}
            <form
              id="exportLandAcquisitionForm"
              action={`${API_BASE_URL}/land-acquisition/export-land`}
              method="POST"
              target="_blank"
              style={{ display: "none" }}
            >
              <input type="hidden" name="project_id_fk" id="exportProject_id_fk" />
              <input type="hidden" name="village" id="exportVillage" />
              <input type="hidden" name="type_of_land" id="exportType_of_land" />
              <input type="hidden" name="sub_category_of_land" id="exportSub_category_of_land" />
              <input type="hidden" name="searchStr" id="exportsearchStr" />
            </form>

            {/* export hidden form */}

            <div className="filterRow">
              <div className="filterOptions">
                <Select
                  value={project}
                  onChange={setProject}
                  options={projectOptions}
                  placeholder="Select Project"
                  isClearable
                  isSearchable
                />
              </div>
              <div className="filterOptions">
                <Select value={typeOfLand}
                  onChange={setTypeOfLand}
                  options={typeOptions}
                  placeholder="Select Type of Land"
                  isClearable
                  isSearchable
                />
              </div>
              <div className="filterOptions">
                <Select
                  value={subCategory}
                  onChange={setSubCategory}
                  options={subOptions}
                  placeholder="Select Sub Category"
                  isClearable isSearchable
                />
              </div>
              <div className="filterOptions">
                <Select
                  value={village}
                  onChange={setVillage}
                  options={villageOptions}
                  placeholder="Select Village"
                  isClearable
                  isSearchable
                />
              </div>
              <button className="btn btn-2 btn-primary" onClick={clearFilters}>Clear Filters</button>
            </div>

            {/* Search Bar */}
            <div className="searchBar">
              <div className="showEntriesCount">
                <label>Show </label>
                <select
                  value={perPage}
                  onChange={(e) => {
                    const newPerPage = Number(e.target.value);
                    setPerPage(newPerPage);
                    setPage(1);
                    fetchData(1, newPerPage, project, typeOfLand, subCategory, village, search);
                  }}
                >
                  {[5, 10, 20, 50, 100].map((size) => (
                    <option key={size} value={size}>{size}</option>
                  ))}
                </select>
                <span> entries</span>
              </div>
              <div className={styles.searchBox}>
                <input
                  type="text"
                  className={`form-control ${styles.searchInputSmall}`}
                  placeholder="Search..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") fetchData(1, perPage, project, typeOfLand, subCategory, village, search);
                  }}
                />
                <button
                  type="button"
                  className="transparent-btn search-btn"
                  onClick={() => fetchData(1, perPage, project, typeOfLand, subCategory, village, search)}
                >
                  <FaSearch size="14" />
                </button>
              </div>
            </div>

            {/* Table */}
            <div className={`dataTable ${styles.tableWrapper}`}>
              <table className={styles.projectTable}>
                <thead>
                  <tr>
				    <th>LA ID</th>
                    <th>Survey No</th>
                    <th>Project</th>
                    <th>Village</th>
                    <th>Type of Land</th>
                    <th>Sub Category</th>
                    <th>Area to be Acquired (Ha)</th>
                    <th>Area Acquired (Ha)</th>
                    <th>Last Update</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan="10" style={{ textAlign: "center" }}>Loading...</td>
                    </tr>
                  ) : data.length > 0 ? (
                    data.map((row, i) => (
                      <tr key={i}>
					    <td>{row.la_id || "-"}</td>
                        <td>{row.survey_number || "-"}</td>
                        <td>{row.project_name || "-"}</td>
                        <td>{row.village || "-"}</td>
                        <td>{row.type_of_land || "-"}</td>
                        <td>{row.sub_category_of_land || "-"}</td>
                        <td>{row.area_to_be_acquired || "-"}</td>
                        <td>{row.area_acquired || "-"}</td>
                        <td>{row.modified_date || "-"}</td>
                        <td>
                          <button
                            className="btn btn-sm btn-outline-primary"
                            onClick={() => navigate("landacquisitionform", { state: { la_id: row.la_id } })}
                          >
                            <MdEditNote
                              size="22"
                            />
                          </button>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="10" style={{ textAlign: "center" }}>No records found</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="paginationRow">
              <div className="entryCount">
                Showing {Math.min((page - 1) * perPage + 1, totalRows)}–
                {Math.min(page * perPage, totalRows)} of {totalRows} entries
              </div>
              <div className="pagination">
                {totalPages > 1 && (
                  <>
                    {/* Previous Button */}
                    <button
                      disabled={page === 1}
                      onClick={() => {
                        setPage(page - 1);
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                      className="pageBtn"
                    >
                      ‹
                    </button>

                    {/* Page Numbers */}
                    {Array.from({ length: totalPages }, (_, i) => i + 1)
                      .filter((pageNumber) => {
                        // Always show first 2 and last 2 pages
                        if (pageNumber <= 2 || pageNumber > totalPages - 2) return true;

                        // Show nearby pages (current -1, current, current +1)
                        if (pageNumber >= page - 1 && pageNumber <= page + 1) return true;

                        return false;
                      })
                      .reduce((acc, pageNumber, index, arr) => {
                        // Insert "..." where gaps exist
                        if (index > 0 && pageNumber - arr[index - 1] > 1) acc.push("...");
                        acc.push(pageNumber);
                        return acc;
                      }, [])
                      .map((item, idx) =>
                        item === "..." ? (
                          <span key={idx} className="ellipsis">
                            ...
                          </span>
                        ) : (
                          <button
                            key={idx}
                            onClick={() => {
                              setPage(item);
                              window.scrollTo({ top: 0, behavior: "smooth" });
                            }}
                            className={`pageBtn ${item === page ? "activePage" : ""}`}
                          >
                            {item}
                          </button>
                        )
                      )}

                    {/* Next Button */}
                    <button
                      disabled={page === totalPages}
                      onClick={() => {
                        setPage(page + 1);
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                      className="pageBtn"
                    >
                      ›
                    </button>
                  </>
                )}
              </div>

            </div>
          </div>
        </>
      )}
      {/* Modal */}
      {showModal && (
        <div
          className="modal-overlay"
          style={{
            position: "fixed",
            inset: 0,
            background: "transparent",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
          }}
        >
          <div
            className="modal-content"
            style={{
              background: "#fff",
              borderRadius: "10px",
              width: "420px",
              maxWidth: "90%",
              padding: "1.5rem",
              boxShadow: "0 5px 15px rgba(0,0,0,0.3)",
            }}
          >
            <h3 className="text-center mb-2">Upload Land Acquisition File</h3>

            <form onSubmit={handleSubmit} encType="multipart/form-data">
              <div className="form-group mb-3 center-align">
                <label className="form-label fw-bold mb-2">Attachment</label>

                <input
                  type="file"
                  id="laUploadFile"
                  name="laUploadFile"
                  accept=".xlsx,.xls"
                  onChange={handleFileChange}
                  required
                  className="form-control"
                />

                {selectedFile && (
                  <p style={{ marginTop: "10px", color: "#475569" }}>
                    Selected: {selectedFile.name}
                  </p>
                )}
              </div>

              <div
                className="modal-actions"
                style={{
                  display: "flex",
                  justifyContent: "space-evenly",
                  marginTop: "1rem",
                }}
              >
                <button
                  type="submit"
                  className="btn btn-primary"
                  style={{ width: "48%" }}
                  disabled={loading}
                >
                  {loading ? "Uploading..." : "Update"}
                </button>

                <button
                  type="button"
                  className="btn btn-white"
                  style={{ width: "48%" }}
                  onClick={closeModal}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {messageModal.show && (
        <div
          style={{
            position: "fixed", inset: 0,
            background: "rgba(0,0,0,0.45)",
            display: "flex", alignItems: "center", justifyContent: "center",
            zIndex: 10000,
          }}
        >
          <div
            style={{
              background: "#fff",
              borderRadius: "12px",
              width: "420px",
              maxWidth: "90%",
              padding: "2rem 1.75rem 1.5rem",
              boxShadow: "0 8px 32px rgba(0,0,0,0.18)",
              textAlign: "center",
              position: "relative",
            }}
          >
            {/* Icon */}
            <div style={{ marginBottom: "1rem" }}>
              {messageModal.type === "success" && (
                <div style={{
                  width: 56, height: 56, borderRadius: "50%",
                  background: "#d1fae5", display: "flex",
                  alignItems: "center", justifyContent: "center",
                  margin: "0 auto",
                }}>
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
                    <circle cx="12" cy="12" r="12" fill="#10b981" />
                    <path d="M7 12.5l3.5 3.5 6.5-7" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
              )}
              {messageModal.type === "error" && (
                <div style={{
                  width: 56, height: 56, borderRadius: "50%",
                  background: "#fee2e2", display: "flex",
                  alignItems: "center", justifyContent: "center",
                  margin: "0 auto",
                }}>
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
                    <circle cx="12" cy="12" r="12" fill="#ef4444" />
                    <path d="M8 8l8 8M16 8l-8 8" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" />
                  </svg>
                </div>
              )}
              {messageModal.type === "warning" && (
                <div style={{
                  width: 56, height: 56, borderRadius: "50%",
                  background: "#fef3c7", display: "flex",
                  alignItems: "center", justifyContent: "center",
                  margin: "0 auto",
                }}>
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
                    <circle cx="12" cy="16" r="1.2" fill="#fff" />
                    <path d="M12 7v5" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" />
                    <circle cx="12" cy="16" r="1.2" fill="#fff" />
                  </svg>
                </div>
              )}
            </div>

            {/* Title */}
            <h3 style={{
              margin: "0 0 0.5rem",
              fontSize: "1.1rem",
              fontWeight: 700,
              color: messageModal.type === "success" ? "#065f46"
                : messageModal.type === "error" ? "#991b1b"
                  : "#92400e",
            }}>
              {messageModal.type === "success" ? "Upload Successful"
                : messageModal.type === "error" ? "Upload Failed"
                  : "Warning"}
            </h3>

            {/* Message */}
            <p style={{
              color: "#475569", fontSize: "0.93rem",
              lineHeight: 1.6, margin: "0 0 1.5rem",
              whiteSpace: "pre-wrap",
            }}>
              {messageModal.text}
            </p>

            {/* OK Button */}
            <button
              className="btn btn-primary"
              style={{ minWidth: 100 }}
              onClick={() => setMessageModal({ show: false, type: "", text: "" })}
            >
              OK
            </button>
          </div>
        </div>
      )}
      <Outlet />
    </div>
  );
}