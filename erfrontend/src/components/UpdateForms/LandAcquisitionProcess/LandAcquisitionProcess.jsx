import React, { useEffect, useState } from "react";
import styles from "./LandAcquisitionProcess.module.css";
import Select from "react-select";
import { CirclePlus } from "lucide-react";
import { LuCloudDownload } from "react-icons/lu";
import { MdEditNote } from "react-icons/md";
import { useNavigate, Outlet, useLocation } from "react-router-dom";
import api from "../../../api/axiosInstance";
import * as XLSX from "xlsx";
import { API_BASE_URL } from "../../../config";

export default function LandAcquisitionProcess() {
  const navigate = useNavigate();
  const location = useLocation();

  const [data, setData] = useState([]);
  const [projects, setProjects] = useState([]);
  const [projectId, setProjectId] = useState("");
  const [search, setSearch] = useState("");
  const [searchTrigger, setSearchTrigger] = useState("");

  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const [totalRecords, setTotalRecords] = useState(0);

  const totalPages = Math.ceil(totalRecords / perPage);
  const [loading, setLoading] = useState(false);
  
  // ================= FETCH PROJECTS =================
  const fetchProjects = async () => {
    const res = await api.get(
      `${API_BASE_URL}/land-acquisition/land-acquisition-process`  
    );

    const options = (res.data.projectsList || []).map((p) => ({
      value: p.project_id,
      label: `${p.project_id} - ${p.project_name || ""}`,
    }));

    setProjects(options);
  };
  // ================= FETCH DATA =================
  const fetchData = async () => {
    try {
      setLoading(true);
	  // CHANGE from POST to GET
	  const res = await api.get(
	    `${API_BASE_URL}/land-acquisition/ajax/get-land-acquisition-process`,
	    {
	      params: {
	        draw: page,
	        start: (page - 1) * perPage,
	        length: perPage,
	        project_id: projectId || "",
	        searchValue: searchTrigger || "",
	      }
	    }
	  );
      setData(res.data?.data || []);
      setTotalRecords(res.data?.recordsTotal || 0);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, []);

  useEffect(() => {
    fetchData();
  }, [page, perPage, projectId, searchTrigger, location]);

  // ================= FRONTEND PAGINATION =================
  // const paginatedData = data.slice(
  //   (page - 1) * perPage,
  //   page * perPage
  // );

  // ================= PAGINATION UI =================
  const renderPageButtons = (page, totalPages, setPageFn) => {
    if (totalPages <= 1) return null;

    const pages = Array.from({ length: totalPages }, (_, i) => i + 1)
      .filter((p) => {
        if (p <= 2 || p > totalPages - 2) return true;
        if (p >= page - 1 && p <= page + 1) return true;
        return false;
      })
      .reduce((acc, p, idx, arr) => {
        if (idx > 0 && p - arr[idx - 1] > 1) acc.push("...");
        acc.push(p);
        return acc;
      }, []);

    return (
      <>
        <button
          disabled={page === 1}
          onClick={() => setPageFn(page - 1)}
          className="pageBtn"
        >
          ‹
        </button>

        {pages.map((item, idx) =>
          item === "..." ? (
            <span key={idx} className="ellipsis">
              ...
            </span>
          ) : (
            <button
              key={idx}
              onClick={() => setPageFn(item)}
              className={`pageBtn ${item === page ? "activePage" : ""}`}
            >
              {item}
            </button>
          )
        )}

        <button
          disabled={page === totalPages}
          onClick={() => setPageFn(page + 1)}
          className="pageBtn"
        >
          ›
        </button>
      </>
    );
  };

  const handleExport = async () => {
    try {
      const res = await api.post(
        `${API_BASE_URL}/land-acquisition/ajax/get-land-acquisition-process`,
        {
          draw: 1,
          start: 0,
          length: 10000,
          project_id: projectId || "",
          searchValue: searchTrigger || "",
        }
      );

      const rows = res.data?.data || [];

      if (!rows.length) return alert("No data");

      const typesOfLands = (r) =>
        [
          r.hasPrivate ? "Private" : null,
          r.hasGovt ? "Government" : null,
          r.hasForest ? "Forest" : null,
        ]
          .filter(Boolean)
          .join(", ") || "-";

      const headers = [
        "LAP ID",
        "Project ID",
        "Project Name",
        "Types of Lands",
        "Area Required (ha)",
        "Area Acquired (ha)",
        "Length Required (km)",
        "Length Acquired (km)",
        "Status",
        "Last Updated",
      ];

      const aoa = [
        headers,
        ...rows.map((r) => [
          r.lapId || "-",
          r.projectId || "-",
          r.projectName || "-",
          typesOfLands(r),
          r.totalAreaRequired ? parseFloat(r.totalAreaRequired).toFixed(2) : "-",
          r.totalAreaAcquired ? parseFloat(r.totalAreaAcquired).toFixed(2) : "-",
          r.totalLengthRequired ? parseFloat(r.totalLengthRequired).toFixed(2) : "-",
          r.totalLengthAcquired ? parseFloat(r.totalLengthAcquired).toFixed(2) : "-",
          r.acquisitionStatus || "-",
          formatDate(r.modifiedDate),
        ]),
      ];

      const ws = XLSX.utils.aoa_to_sheet(aoa);

      // ===== AUTO-FIT COLUMN WIDTHS =====
      const colWidths = headers.map((header, colIdx) => {
        const maxLen = aoa.reduce((max, row) => {
          const cellVal = row[colIdx] != null ? String(row[colIdx]) : "";
          return Math.max(max, cellVal.length);
        }, 0);
        // +2 padding, cap so very long project names don't blow out the sheet
        return { wch: Math.min(Math.max(maxLen + 2, 10), 45) };
      });
      ws["!cols"] = colWidths;

      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Data");

      XLSX.writeFile(wb, "LandAcquisitionProcess.xlsx");
    } catch (err) {
      console.error("Export failed:", err);
      alert("Export failed. Check console for details.");
    }
  };

  const handleAdd = () => navigate("landacquisitionprocessform");
  const handleEdit = (id) =>
    navigate(`landacquisitionprocessform/${id}`);

  // ================= DATE FORMAT =================
  const formatDate = (d) => {
    if (!d) return "-";
    const date = new Date(d);
    if (isNaN(date)) return d;
    return `${date.getDate()}-${date.getMonth() + 1}-${date.getFullYear()}`;
  };

      const isLAPForm = location.pathname.endsWith(
    "/landacquisitionprocessform"
  );
  return (
    <div className={styles.container}>
      {/* HEADER */}
      { !isLAPForm &&(
      <div className="pageHeading">
        <h2>Land Acquisition Process</h2>

        <div style={{ display: "flex", gap: 10 }}>
          <button className="btn btn-primary" onClick={handleAdd}>
            <CirclePlus size={16} /> Add
          </button>

          <button className="btn btn-primary" onClick={handleExport}>
            <LuCloudDownload size={16} /> Export
          </button>
        </div>
      </div>
      )}


      {!isLAPForm && (
        
        <div className="innerPage">

      {/* FILTERS */}
      <div className={styles.filterRow}>
        <Select
          options={projects}
          isClearable
          placeholder="Select Project"
          value={projects.find(p => p.value === projectId) || null}
          onChange={(opt) => {
            setProjectId(opt?.value || "");
            setPage(1);
          }}
        />

        {/* SEARCH */}
        <div style={{ position: "relative" }}>
          <input
            className="form-control"
            placeholder="Search..."
            value={search}
            onChange={(e) => {
              const val = e.target.value;
              setSearch(val);
              setSearchTrigger(val);
              setPage(1);
            }}
            style={{ paddingRight: 30 }}
          />

          {search && (
            <span
              onClick={() => {
                setSearch("");
                setSearchTrigger("");
                setPage(1);
              }}
              style={{
                position: "absolute",
                right: 10,
                top: "50%",
                transform: "translateY(-50%)",
                cursor: "pointer",
              }}
            >
              ✕
            </span>
          )}
        </div>
      </div>

      {/* TABLE */}
      <div className="dataTable">

        <div className="showEntriesCount">
          <label>Show </label>
          <select
            value={perPage}
            onChange={(e) => {
              setPerPage(Number(e.target.value));
              setPage(1);
            }}
          >
            {[5, 10, 25, 50].map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
          <span> entries</span>
        </div>

		<div
		  className="table-responsive"
		  style={{ overflowX: "auto", maxWidth: "100%" }}
		>          <table className={styles.projectTable}>
		<thead>
		  <tr>
		    <th style={{ minWidth: "130px" }}>LAP ID</th>
		    <th style={{ minWidth: "120px" }}>Project ID</th>
		    <th style={{ minWidth: "200px" }}>Project Name</th>
		    <th style={{ minWidth: "150px" }}>Types of Lands</th>
		    <th style={{ minWidth: "150px" }}>Area Required (ha)</th>
		    <th style={{ minWidth: "150px" }}>Area Acquired (ha)</th>
		    <th style={{ minWidth: "160px" }}>Length Required (km)</th>
		    <th style={{ minWidth: "160px" }}>Length Acquired (km)</th>
		    <th style={{ minWidth: "130px" }}>Status</th>
		    <th style={{ minWidth: "130px" }}>Last Updated</th>
		    <th style={{ minWidth: "80px" }}>Action</th>
		  </tr>
		</thead>

		<tbody>
		  {loading ? (
		    <tr>
		      <td colSpan="11" style={{ textAlign: "center" }}>Loading...</td>
		    </tr>
		  ) : data.length > 0 ? (
		    data.map((r, i) => (
		      <tr key={i}>
		        <td>{r.lapId || "-"}</td>
		        <td>{r.projectId || "-"}</td>
		        <td>{r.projectName || "-"}</td>
		        <td>
		          {[
		            r.hasPrivate ? "Private" : null,
		            r.hasGovt ? "Government" : null,
		            r.hasForest ? "Forest" : null,
		          ]
		            .filter(Boolean)
		            .join(", ") || "-"}
		        </td>
		        <td>{r.totalAreaRequired ? parseFloat(r.totalAreaRequired).toFixed(2) : "-"}</td>
		        <td>{r.totalAreaAcquired ? parseFloat(r.totalAreaAcquired).toFixed(2) : "-"}</td>
		        <td>{r.totalLengthRequired ? parseFloat(r.totalLengthRequired).toFixed(2) : "-"}</td>
		        <td>{r.totalLengthAcquired ? parseFloat(r.totalLengthAcquired).toFixed(2) : "-"}</td>
		        <td>{r.acquisitionStatus || "-"}</td>
		        <td>{formatDate(r.modifiedDate)}</td>
		        <td>
		          <button onClick={() => handleEdit(r.id)}>
		            <MdEditNote size={18} />
		          </button>
		        </td>
		      </tr>
		    ))
		  ) : (
		    <tr>
		      <td colSpan="11" style={{ textAlign: "center" }}>No data found</td>
		    </tr>
		  )}
		</tbody>
          </table>
        </div>

        {/* PAGINATION */}
        <div className="paginationRow">
          <div>
            Showing {(page - 1) * perPage + 1} -{" "}
            {Math.min(page * perPage, totalRecords)} of {totalRecords}
          </div>

          <div className="pagination">
            {renderPageButtons(page, totalPages, setPage)}
          </div>
        </div>
      </div>
      </div>
        )}

      <Outlet />
    </div>
  );
}