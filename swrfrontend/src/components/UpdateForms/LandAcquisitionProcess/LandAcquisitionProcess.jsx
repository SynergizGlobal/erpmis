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
      `${API_BASE_URL}/land-acquisition/land-acquisition-process-grid`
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

      const res = await api.post(
        `${API_BASE_URL}/land-acquisition/ajax/get-land-acquisition-process`,
        {
          draw: page,
          start: (page - 1) * perPage,
          length: perPage,
          project_id: projectId || "",
          la_file_type: "",
          searchValue: searchTrigger || "",
        }
      );

      const rows = res.data?.data || [];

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

  // ================= EXPORT =================
  const handleExport = async () => {
    const res = await api.post(
      `${API_BASE_URL}/land-acquisition/ajax/get-land-acquisition-process`,
      {
        start: 0,
        length: 10000,
        project_id: projectId,
        searchValue: searchTrigger,
      }
    );

    const rows = res.data?.data || [];

    if (!rows.length) return alert("No data");

    const ws = XLSX.utils.aoa_to_sheet([
      ["LA ID", "Project ID", "Project Name"],
      ...rows.map((r) => [r.laId, r.projectId, r.projectName]),
    ]);

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Data");

    XLSX.writeFile(wb, "Land.xlsx");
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
		    <th style={{ minWidth: "120px" }}>LA ID</th>
		    <th style={{ minWidth: "120px" }}>Project ID</th>
		    <th style={{ minWidth: "200px" }}>Project Name</th>

		    <th style={{ minWidth: "140px" }}>Submission to GM</th>
		    <th style={{ minWidth: "140px" }}>Approval of GM</th>

		    <th style={{ minWidth: "150px" }}>Draft Letter RP</th>
		    <th style={{ minWidth: "150px" }}>Date Approval RP</th>
		    <th style={{ minWidth: "160px" }}>Upload Gazette RP</th>
		    <th style={{ minWidth: "150px" }}>Publication RP</th>

		    <th style={{ minWidth: "150px" }}>Proposal to DC</th>
		    <th style={{ minWidth: "150px" }}>Nomination CA</th>

		    <th style={{ minWidth: "150px" }}>Draft Letter CA</th>
		    <th style={{ minWidth: "150px" }}>Approval CA</th>
		    <th style={{ minWidth: "160px" }}>Upload Gazette CA</th>
		    <th style={{ minWidth: "150px" }}>Publication CA</th>

		    <th style={{ minWidth: "150px" }}>Last Updated</th>
		    <th style={{ minWidth: "80px" }}>Action</th>
		  </tr>
		</thead>

        <tbody>
      {loading ? (
        <tr>
          <td colSpan="17" style={{ textAlign: "center" }}>
            Loading...
          </td>
        </tr>
      ) : data.length > 0 ? (
        data.map((r, i) => (
          <tr key={i}>
            <td>{r.laId}</td>
            <td>{r.projectId}</td>
            <td>{r.projectName}</td>

            <td>{formatDate(r.submissionOfProposalToGM)}</td>
            <td>{formatDate(r.approvalOfGM)}</td>

            <td>{formatDate(r.draftLetterToConForApprovalRP)}</td>
            <td>{formatDate(r.dateOfApprovalOfConstructionRP)}</td>
            <td>{formatDate(r.dateOfUploadingOfGazetteNotificationRP)}</td>
            <td>{formatDate(r.publicationInGazetteRP)}</td>

            <td>{formatDate(r.dateOfProposalToDCForNomination)}</td>
            <td>{formatDate(r.dateOfNominationOfCompetentAuthority)}</td>

            <td>{formatDate(r.draftLetterToConForApprovalCA)}</td>
            <td>{formatDate(r.dateOfApprovalOfConstructionCA)}</td>
            <td>{formatDate(r.dateOfUploadingOfGazetteNotificationCA)}</td>
            <td>{formatDate(r.publicationInGazetteCA)}</td>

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
          <td colSpan="17" style={{ textAlign: "center" }}>
            No data found
          </td>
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