import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import api from "../../../api/axiosInstance";
import Select from "react-select";
import styles from './OverviewDashboard.module.css';

import { CirclePlus } from "lucide-react";
import { MdEditNote, MdDelete } from 'react-icons/md';
import { BiListPlus } from 'react-icons/bi';
import { MdOutlineDeleteSweep } from 'react-icons/md';

// ─── helpers ──────────────────────────────────────────────────────────────────
const toFormData = (obj) => {
  const params = new URLSearchParams();
  Object.entries(obj).forEach(([k, v]) => {
    if (v !== undefined && v !== null) params.append(k, v);
  });
  return params;
};

const FORM_HEADERS = { headers: { "Content-Type": "application/x-www-form-urlencoded" } };

const emptyArchiveRow = () => ({ archive_date: "", archive_url: "" });
const emptyAccessRow  = () => ({ user_roles: [], user_types: [], users: [] });
const emptyFilter     = () => ({ name: "", queryType: "Static", query: "" });

// ─── Date format helpers ───────────────────────────────────────────────────────
const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun",
                 "Jul","Aug","Sep","Oct","Nov","Dec"];

const toBackendDate = (val) => {
  if (!val || !val.includes("-")) return val;
  const parts = val.split("-");
  if (parts.length !== 3) return val;
  const [yyyy, mm, dd] = parts;
  const monthIdx = parseInt(mm, 10) - 1;
  if (monthIdx < 0 || monthIdx > 11) return val;
  return `${dd}-${MONTHS[monthIdx]}-${yyyy}`;
};

const toInputDate = (val) => {
  if (!val || !val.includes("-")) return "";
  const parts = val.split("-");
  if (parts.length !== 3) return "";
  const [dd, mon, yyyy] = parts;
  const monthIdx = MONTHS.findIndex(m => m.toLowerCase() === mon.toLowerCase());
  if (monthIdx === -1) return "";
  return `${yyyy}-${String(monthIdx + 1).padStart(2, "0")}-${dd.padStart(2, "0")}`;
};

// ─── Pagination ───────────────────────────────────────────────────────────────
const getPageNumbers = (currentPage, totalPages) => {
  if (totalPages <= 6) return Array.from({ length: totalPages }, (_, i) => i + 1);
  if (currentPage <= 3) return [1, 2, 3, 4, '...', totalPages];
  if (currentPage >= totalPages - 2) return [1, '...', totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
  return [1, '...', currentPage - 1, currentPage, currentPage + 1, '...', totalPages];
};

export default function OverviewDashboard() {

  const navigate  = useNavigate();
  const { state } = useLocation();

  const [parentList, setParentList] = useState([]);
  const [userRoles,  setUserRoles]  = useState([]);
  const [userTypes,  setUserTypes]  = useState([]);
  const [users,      setUsers]      = useState([]);

  const [parentFilterOptions, setParentFilterOptions] = useState([]);
  const [statusFilterOptions, setStatusFilterOptions] = useState([]);

  const [rows,    setRows]    = useState([]);
  const [loading, setLoading] = useState(false);
  const [toast,   setToast]   = useState({ msg: "", type: "" });

  const [parentFilter, setParentFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const [page,     setPage]     = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [search,   setSearch]   = useState("");

  const [showModal, setShowModal] = useState(false);
  const [editRow,   setEditRow]   = useState(null);

  const [form, setForm] = useState({
    dashboard_name: "", parent_id: "0", dashboard_url: "",
    order: "", status: "Active", source_field_name: "",
  });

  const [accessRow,     setAccessRow]     = useState(emptyAccessRow());
  const [archiveRows,   setArchiveRows]   = useState([emptyArchiveRow()]);
  const [errors,        setErrors]        = useState({});
  const [existingNames, setExistingNames] = useState([]);

  const archiveScrollRef = useRef(null);
  const shouldScrollArchiveRef = useRef(false);

  // ─── Filter Config State ──────────────────────────────────────────────────────
  const [filterConfigs,    setFilterConfigs]    = useState({});
  const [showFilterPopup,  setShowFilterPopup]  = useState(false);
  const [filterPopupRow,   setFilterPopupRow]   = useState(null);
  const [filterPopupData,  setFilterPopupData]  = useState([]);
  const [filterSaving,     setFilterSaving]     = useState(false);

  // "ask" mode — shown when no existing filters, user picks how many
  const [filterAskMode,    setFilterAskMode]    = useState(false);
  const [filterAskCount,   setFilterAskCount]   = useState("");

  // ════════════════════════════════════════════════════════════════════════════
  // ON MOUNT
  // ════════════════════════════════════════════════════════════════════════════
  useEffect(() => {
    fetchInitialData();
    fetchAllFilterOptions();
    fetchTableData("", "");
  }, []);

  const fetchInitialData = async () => {
    try {
      const res = await api.get("/ajax/getInitialData");
      const d   = res.data;
      setParentList(d.parentList || []);
      setUserRoles (d.user_roles || []);
      setUserTypes (d.user_types || []);
      setUsers     (d.users      || []);
    } catch (err) { console.error("getInitialData error:", err); }
  };

  const fetchAllFilterOptions = async () => {
    try {
      const [pRes, sRes] = await Promise.all([
        api.post("/ajax/getParentFilterList", toFormData({ parent_id: "", status: "" }), FORM_HEADERS),
        api.post("/ajax/getStatusFilterList", toFormData({ parent_id: "", status: "" }), FORM_HEADERS),
      ]);
      setParentFilterOptions(pRes.data || []);
      setStatusFilterOptions(sRes.data || []);
    } catch (err) { console.error("fetchAllFilterOptions error:", err); }
  };

  const loadAllFilters = async (rowsData) => {
    // Priority:
    // 1. Use query_type from DB if present ("Static" / "Dynamic")
    // 2. Fall back to URL detection for old rows where query_type is NULL
    const resolveQueryType = (dbQueryType, queryValue) => {
      if (dbQueryType && dbQueryType.trim() !== "") return dbQueryType.trim(); // ← use DB value
      // fallback for legacy NULL rows — detect from value
      if (!queryValue || queryValue.trim() === "") return "Static";
      const t = queryValue.trim().toLowerCase();
      return (t.startsWith("http://") || t.startsWith("https://")) ? "Static" : "Dynamic";
    };

    try {
      const allConfigs = {};
      await Promise.all(
        rowsData.map(async (row) => {
			console.log("First row:", rowsData[0]);
          try {
			const res = await api.get("/ajax/getLeftMenuFilters", {
				params: {
				  dashboard_menu_id_fk: (!row.parent_id || row.parent_id === "0")
				    ? row.dashboard_id
				    : row.parent_id,

				  dashboard_sub_menu_id_fk: (!row.parent_id || row.parent_id === "0")
				    ? null
				    : row.dashboard_id
				}
			});
            const filters = res.data || [];
			//const rowType  = row.row_type || row.rowType || "parent";
			//const configKey = `${row.rowType}_${row.dashboard_id}`;
            if (filters.length > 0) {
				const isParent = (!row.parent_id || row.parent_id === "0");

				const configKey = isParent
				  ? `menu_${row.dashboard_id}`
				  : `submenu_${row.dashboard_id}`;

				allConfigs[configKey] = {
				  count: filters.length,
				  filters: filters.map(f => ({
				    filter_id: f.filter_id || null,
				    name: f.filter_label_name || "",
				    queryType: resolveQueryType(f.query_type, f.query_for_filter_options),
				    query: f.query_for_filter_options || "",
				  }))
				};
            }
          } catch (err) { console.error("Error loading filters for", row.dashboard_id, err); }
        })
      );
      setFilterConfigs(allConfigs);
    } catch (err) { console.error("loadAllFilters error:", err); }
  };

  const fetchTableData = async (parent_id, status) => {
    setLoading(true);
    try {
      const res  = await api.post("/ajax/getLeftMenuList", toFormData({ parent_id, status }), FORM_HEADERS);
      const data = res.data || [];
      setRows(data);
      await loadAllFilters(data);
      setExistingNames(data.map(r => (r.dashboard_name || "").trim().toLowerCase()));
    } catch (err) { console.error("getLeftMenuList error:", err); }
    finally { setLoading(false); }
  };
  

  // ════════════════════════════════════════════════════════════════════════════
  // FILTER BAR
  // ════════════════════════════════════════════════════════════════════════════
  const handleParentFilterChange = (val) => { setParentFilter(val); setPage(1); fetchTableData(val, statusFilter); };
  const handleStatusFilterChange = (val) => { setStatusFilter(val); setPage(1); fetchTableData(parentFilter, val); };
  const clearFilters = () => { setParentFilter(""); setStatusFilter(""); setSearch(""); setPage(1); fetchTableData("", ""); };

  // ════════════════════════════════════════════════════════════════════════════
  // SEARCH + PAGINATION
  // ════════════════════════════════════════════════════════════════════════════
  const filtered = useMemo(() => {
      if (!search) return rows;
      const q = search.toLowerCase();
      return rows.filter(r => {
          // handle both snake_case and camelCase field names
          const name = (r.dashboard_name || r.dashboardName || "").toLowerCase();
          return name.includes(q);
      });
  }, [rows, search]);

  const totalPages = Math.ceil(filtered.length / pageSize);
  const pagedData  = filtered.slice((page - 1) * pageSize, page * pageSize);

  // ════════════════════════════════════════════════════════════════════════════
  // MODAL OPEN — ADD / EDIT
  // ════════════════════════════════════════════════════════════════════════════
  const openAdd = () => {
    setEditRow(null);
    setForm({ dashboard_name: "", parent_id: "0", dashboard_url: "", order: "", status: "Active", source_field_name: "" });
    setAccessRow(emptyAccessRow());
    setArchiveRows([emptyArchiveRow()]);
    setErrors({});
    setShowModal(true);
  };

  const openEdit = (row) => {
    setEditRow(row);
    setForm({
      dashboard_name:    row.dashboard_name    || "",
      parent_id:         row.parent_id         || "0",
      dashboard_url:     row.dashboard_url     || "",
      order:             row.order             || "",
      status:            row.status            || "Active",
      source_field_name: row.source_field_name || "",
    });
    setAccessRow({
      user_roles: row.user_roles ? row.user_roles.split(",").filter(Boolean) : [],
      user_types: row.user_types ? row.user_types.split(",").filter(Boolean) : [],
      users:      row.users      ? row.users.split(",").filter(Boolean)      : [],
    });
    const dates = row.archive_dates ? row.archive_dates.split(",") : [""];
    const urls  = row.archive_urls  ? row.archive_urls.split(",")  : [""];
    const len   = Math.max(dates.length, urls.length, 1);
    setArchiveRows(Array.from({ length: len }, (_, i) => ({
      archive_date: toInputDate(dates[i] || ""),
      archive_url:  urls[i] || "",
    })));
    setErrors({});
    setShowModal(true);
  };

  // ════════════════════════════════════════════════════════════════════════════
  // ARCHIVE ROW HELPERS
  // ════════════════════════════════════════════════════════════════════════════
  const addArchiveRow = () => {
    shouldScrollArchiveRef.current = true;
    setArchiveRows(prev => [...prev, emptyArchiveRow()]);
  };
  const removeArchiveRow = (i) => setArchiveRows(prev => prev.filter((_, idx) => idx !== i));
  const updateArchiveRow = (i, field, val) =>
    setArchiveRows(prev => prev.map((r, idx) => idx === i ? { ...r, [field]: val } : r));

  useEffect(() => {
    if (!shouldScrollArchiveRef.current) return;

    shouldScrollArchiveRef.current = false;
    const scrollContainer = archiveScrollRef.current;
    if (scrollContainer) {
      scrollContainer.scrollTo({ top: scrollContainer.scrollHeight, behavior: "auto" });
    }
  }, [archiveRows.length]);

  // ════════════════════════════════════════════════════════════════════════════
  // VALIDATE
  // ════════════════════════════════════════════════════════════════════════════
  const validate = () => {
    const errs = {};
    if (!form.dashboard_name?.trim()) {
      errs.dashboard_name = "Name is required";
    } else {
      const newName = form.dashboard_name.trim().toLowerCase();
      const isDupe  = existingNames.some(n =>
        editRow ? n === newName && n !== (editRow.dashboard_name || "").trim().toLowerCase() : n === newName
      );
      if (isDupe) errs.dashboard_name = `"${form.dashboard_name}" already exists`;
    }
    if (!form.status) errs.status = "Status is required";
    return errs;
  };

  // ════════════════════════════════════════════════════════════════════════════
  // SAVE DASHBOARD
  // ════════════════════════════════════════════════════════════════════════════
  const onSave = async () => {
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }

    const params = new URLSearchParams();
    if (editRow) {
      params.append("dashboard_id", editRow.dashboard_id);
      params.append("value_new",    form.dashboard_name);
      params.append("value_old",    editRow.dashboard_name);
    } else {
      params.append("dashboard_name", form.dashboard_name);
    }
    params.append("parent_id",         form.parent_id         || "0");
    params.append("dashboard_url",     form.dashboard_url     || "");
    params.append("order",             form.order             || "");
    params.append("status",            form.status);
    params.append("source_field_name", form.source_field_name || "");
    params.append("show_left_menu",    "Yes");
    params.append("access_user_roles", accessRow.user_roles.length ? accessRow.user_roles.join("~$~") : "");
    params.append("access_user_types", accessRow.user_types.length ? accessRow.user_types.join("~$~") : "");
    params.append("access_users",      accessRow.users.length      ? accessRow.users.join("~$~")      : "");
    archiveRows.forEach(r => {
      params.append("archive_date", r.archive_date ? toBackendDate(r.archive_date) : "");
      params.append("archive_url",  r.archive_url  || "");
    });
    params.append("rowNo", archiveRows.length);

    try {
      const res = await api.post(editRow ? "/update-left-menu" : "/add-left-menu", params, FORM_HEADERS);
      const isSuccess = res.data?.success === true || res.data === true || res.data?.success === "true"
                     || (res.status >= 200 && res.status < 300 && res.data?.success !== false);
      showToast(res.data?.message || (isSuccess ? (editRow ? "Updated successfully." : "Added successfully.") : "Operation failed."),
        isSuccess ? "success" : "error");
      setShowModal(false);
      await fetchTableData(parentFilter, statusFilter);
      fetchAllFilterOptions();
    } catch (err) {
      console.error("Save error:", err);
      showToast("Operation failed. Try again.", "error");
      await fetchTableData(parentFilter, statusFilter);
    }
  };

  // ════════════════════════════════════════════════════════════════════════════
  // DELETE
  // ════════════════════════════════════════════════════════════════════════════
  const onDelete = async (row) => {
    if (!window.confirm("Are you sure you want to delete this record?")) return;
    try {
      const res = await api.post("/delete-left-menu", toFormData({ dashboard_id: row.dashboard_id }), FORM_HEADERS);
      const isSuccess = res.data?.success === true || res.data === true || res.data?.success === "true"
                     || (res.status >= 200 && res.status < 300 && res.data?.success !== false);
      showToast(res.data?.message || (isSuccess ? "Deleted successfully." : "Delete failed."), isSuccess ? "success" : "error");
      await fetchTableData(parentFilter, statusFilter);
      fetchAllFilterOptions();
    } catch (err) {
      console.error("Delete error:", err);
      showToast("Delete failed. Try again.", "error");
      await fetchTableData(parentFilter, statusFilter);
    }
  };

  // ════════════════════════════════════════════════════════════════════════════
  // FILTER POPUP — open
  // ════════════════════════════════════════════════════════════════════════════
  const openFilterPopup = (row) => {
    setFilterPopupRow(row);

    const isParent = (!row.parent_id || row.parent_id === "0");

    const configKey = isParent
      ? `menu_${row.dashboard_id}`
      : `submenu_${row.dashboard_id}`;

    const savedConfig = filterConfigs[configKey];

    console.log("Opening popup for:", configKey, savedConfig);

    if (savedConfig && savedConfig.filters?.length > 0) {
      // 👉 existing filters → show edit UI
      setFilterAskMode(false);   // ✅ IMPORTANT
      setFilterAskCount(savedConfig.filters.length);
      setFilterPopupData(savedConfig.filters);
    } else {
      // 👉 no filters → show ASK screen
      setFilterAskMode(true);    // ✅ THIS WAS MISSING
      setFilterAskCount("");
      setFilterPopupData([]);
    }

    setShowFilterPopup(true);
  };
  
  // User confirmed count in "ask" mode → build N empty filter sections
  const confirmFilterCount = () => {
    const cnt = Number(filterAskCount);
    if (!cnt || cnt < 1) return;
    setFilterPopupData(Array.from({ length: cnt }, () => emptyFilter()));
    setFilterAskMode(false);
  };

  // "+" button — add one more filter section at the bottom
  const addFilterSection = () => setFilterPopupData(prev => [...prev, emptyFilter()]);

  // Remove a filter section
  const removeFilterSection = (i) => setFilterPopupData(prev => prev.filter((_, idx) => idx !== i));

  // Update a single field inside one filter
  const updateFilterField = (index, field, value) =>
    setFilterPopupData(prev => prev.map((f, i) => i === index ? { ...f, [field]: value } : f));

  // ════════════════════════════════════════════════════════════════════════════
  // FILTER POPUP — save
  // ════════════════════════════════════════════════════════════════════════════
  const saveFilterConfig = async () => {
    const id = filterPopupRow.dashboard_id;
	const isParent = (!filterPopupRow.parent_id || filterPopupRow.parent_id === "0");

	const configKey = isParent
	  ? `menu_${id}`
	  : `submenu_${id}`;
	
    setFilterSaving(true);
    try {
      const payload = filterPopupData.map((f, index) => ({
		dashboard_menu_id_fk: (!filterPopupRow.parent_id || filterPopupRow.parent_id === "0") ? id : filterPopupRow.parent_id,
		dashboard_sub_menu_id_fk: filterPopupRow.parent_id === "0" ? null : id,
        filter_id:                f.filter_id || null,   // ← send filter_id so DAO can UPDATE
        filter_label_name:        f.name,
        query_for_filter_options: f.query,
        query_type:               f.queryType,           // ← Static / Dynamic
        priority:                 index + 1,
        status:                   filterPopupRow.status,
      }));

      const res = await api.post("/ajax/saveLeftMenuFilters", payload,
        { headers: { "Content-Type": "application/json" } });

      if (res.data?.success) {
        showToast("Filters saved successfully", "success");
      } else {
        showToast("Failed to save filters", "error");
      }

      setFilterConfigs(prev => ({
        ...prev,
        [configKey]: { count: filterPopupData.length, filters: filterPopupData }
      }));
      setShowFilterPopup(false);
    } catch (err) {
      console.error("Save filters error:", err);
      showToast("Error saving filters", "error");
    } finally {
      setFilterSaving(false);
    }
  };

  const closeFilterPopup = () => {
    setShowFilterPopup(false);
    setFilterPopupRow(null);
    setFilterPopupData([]);
    setFilterAskMode(false);
    setFilterAskCount("");
  };

  const showToast = (msg, type) => {
    setToast({ msg, type });
    setTimeout(() => setToast({ msg: "", type: "" }), 3500);
  };

  const userRoleOptions = userRoles.map(r => ({ value: r.access_value_id, label: r.access_value_id }));
  const userTypeOptions = userTypes.map(t => ({ value: t.access_value_id, label: t.access_value_id }));
  const userOptions     = users.map(u => ({
    value: u.access_value_id,
    label: u.access_value_name ? `${u.access_value_id} - ${u.access_value_name}` : u.access_value_id
  }));

  const HEADER_COLOR = "#3d5080";
  const thStyle = { backgroundColor: HEADER_COLOR, color: "#fff", fontWeight: 600, padding: "10px 12px" };

  // ════════════════════════════════════════════════════════════════════════════
  // RENDER
  // ════════════════════════════════════════════════════════════════════════════
  return (
    <div className={styles.container}>

      {/* HEADER */}
      <div className="pageHeading">
        <h2>Overview Dashboard</h2>
        <div className="rightBtns">
          <button className="btn btn-primary" onClick={openAdd}>
            <CirclePlus size={16} /> Add Dashboard
          </button>
        </div>
      </div>

      {/* TOAST */}
      {toast.msg && (
        <div className={`alert ${toast.type === "success" ? "alert-success" : "alert-danger"}`}
             style={{ margin: "0 0 12px 0" }}>
          {toast.msg}
        </div>
      )}

      <div className="innerPage">

        {/* FILTER BAR */}
        <div className={styles.filterRow}>
          <div className={`filterOptions ${styles.statusFilter}`}>
            <label>Parent</label>
            <select value={parentFilter} onChange={e => handleParentFilterChange(e.target.value)}>
              <option value="">Select</option>
              {parentFilterOptions.map((p, i) => (
                <option key={i} value={p.parent_name}>{p.parent_name}</option>
              ))}
            </select>
          </div>

          <div className={`filterOptions ${styles.statusFilter}`}>
            <label>Status</label>
            <select value={statusFilter} onChange={e => handleStatusFilterChange(e.target.value)}>
              <option value="">Select</option>
              {statusFilterOptions.map((s, i) => (
                <option key={i} value={s.status}>{s.status}</option>
              ))}
            </select>
          </div>

          <button className="btn btn-2 btn-primary" style={{ minWidth: 100 }}
                  type="button" onClick={clearFilters}>
            Clear Filters
          </button>
        </div>
        <br />

        {/* TABLE CONTROLS */}
        <div className={styles.tableTopRow}>
          <div className="showEntriesCount">
            Show
            <select value={pageSize} onChange={e => { setPageSize(+e.target.value); setPage(1); }}>
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
            </select>
            entries
          </div>
          <div className={styles.searchWrapper}>
            <input className={styles.searchInput} placeholder="Search"
                   value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />
            <span className={styles.searchIcon}>🔍</span>
          </div>
        </div>

        {/* TABLE */}
        <div className={`dataTable ${styles.tableWrapper}`}>
          {loading ? (
            <div style={{ textAlign: "center", padding: "2rem" }}>Loading...</div>
          ) : (
            <table className={styles.projectTable}>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Parent</th>
                  <th>LevelType</th>
                  <th>Status</th>
                  <th>Filters</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {pagedData.length === 0 ? (
                  <tr><td colSpan={6} style={{ textAlign: "center" }}>No records found</td></tr>
                ) : (
                  pagedData.map((row, idx) => {
					const isParent = (!row.parent_id || row.parent_id === "0");

					const configKey = isParent
					  ? `menu_${row.dashboard_id}`
					  : `submenu_${row.dashboard_id}`;

					const savedConfig = filterConfigs[configKey];
                    return (
                      <tr key={row.dashboard_id}>
                        <td>{row.dashboard_name}</td>
                        <td>{row.parent_name || (String(row.parent_id) === "0" || !row.parent_id ? "—" : row.parent_id)}</td>
                        <td>{row.level_type}</td>
                        <td>{row.status}</td>

                        {/* ── Filters column — Add Filter button ────────────── */}
                        <td>
                          <button
                            className="btn btn-2 btn-outline-primary"
                            onClick={() => openFilterPopup(row)}
                            style={{ fontSize: 12, padding: "4px 10px", whiteSpace: "nowrap",
                                     display: "flex", alignItems: "center", gap: 5 }}
                          >
                            <BiListPlus size={18} />
                            {savedConfig ? "Edit Filters" : "Add Filter"}
                          </button>
                        </td>

                        <td>
                          <div className="d-flex align-items-center gap-10">
                            <button className="btn btn-2 btn-outline-primary" onClick={() => openEdit(row)}>
                              <MdEditNote size={22} />
                            </button>
                            <button className="btn btn-2 btn-outline-danger" onClick={() => onDelete(row)}>
                              <MdDelete size={20} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          )}
        </div>

        {/* PAGINATION */}
        {filtered.length > 0 && (
          <div className={styles.paginationBar}>
            <div>
              Showing {(page - 1) * pageSize + 1} to{" "}
              {Math.min(page * pageSize, filtered.length)} of {filtered.length} entries
            </div>
            <div className={styles.paginationBtns}>
              <button onClick={() => setPage(p => p - 1)} disabled={page === 1} className={styles.paginationNav}>
                « Prev
              </button>
              {getPageNumbers(page, totalPages).map((p, i) =>
                p === '...'
                  ? <span key={`ellipsis-${i}`} className={styles.paginationDots}>...</span>
                  : <button key={p} onClick={() => setPage(p)}
                      className={`${styles.pageBtn} ${page === p ? styles.active : ""}`}
                      style={page === p ? { backgroundColor: "#1e3a5f", color: "#fff", borderColor: "#1e3a5f", fontWeight: 600 } : {}}>
                      {p}
                    </button>
              )}
              <button onClick={() => setPage(p => p + 1)} disabled={page === totalPages} className={styles.paginationNav}>
                Next »
              </button>
            </div>
          </div>
        )}

        {/* ADD / EDIT DASHBOARD MODAL */}
        {showModal && (
          <div className={styles.modalOverlay}>
            <div className={`${styles.modal} ${styles.dashboardModal}`} style={{ maxWidth: 800, width: "95%" }}>

              <div className={styles.modalHeader} style={{ backgroundColor: HEADER_COLOR, color: "#fff" }}>
                <span>{editRow ? "Edit Module" : "Add Module"}</span>
                <span style={{ cursor: "pointer" }} onClick={() => setShowModal(false)}>✕</span>
              </div>

              <div className={styles.modalBody}>
                <div className="form-row">
                  <div className="form-field">
                    <label>Name <span className="red">*</span></label>
                    <input placeholder="Name" value={form.dashboard_name}
                      onChange={e => setForm({ ...form, dashboard_name: e.target.value })} />
                    {errors.dashboard_name && <span className="text-danger">{errors.dashboard_name}</span>}
                  </div>
                  <div className="form-field">
                    <label>Parent</label>
                    <select value={form.parent_id} onChange={e => setForm({ ...form, parent_id: e.target.value })}>
                      <option value="0">None (Top Level)</option>
                      {parentList.map(p => (
                        <option key={p.dashboard_id} value={String(p.dashboard_id)}>{p.dashboard_name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-field">
                    <label>Link</label>
                    <input placeholder="Dashboard URL" value={form.dashboard_url}
                      onChange={e => setForm({ ...form, dashboard_url: e.target.value })} />
                  </div>
                  <div className="form-field">
                    <label>Order</label>
                    <input type="number" placeholder="Order" value={form.order}
                      onChange={e => setForm({ ...form, order: e.target.value })} />
                  </div>
                  <div className="form-field">
                    <label>Status <span className="red">*</span></label>
                    <select value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}>
                      <option value="">Select</option>
                      <option value="Active">Active</option>
                      <option value="Inactive">Inactive</option>
                    </select>
                    {errors.status && <span className="text-danger">{errors.status}</span>}
                  </div>
                  <div className="form-field">
                    <label>Work Filter Name</label>
                    <input placeholder="Work Filter Name" value={form.source_field_name}
                      onChange={e => setForm({ ...form, source_field_name: e.target.value })} />
                  </div>
                </div>

                {/* ACCESS PERMISSIONS */}
                <div style={{ marginTop: 20 }}>
                  <h6 style={{ fontWeight: 600, textAlign: "center" }}>Left Side Menu Access Details</h6>
                  <div className={styles.modalTableWrapper}>
                    <table className={`${styles.projectTable} ${styles.modalTable} ${styles.accessTable}`}>
                      <thead>
                        <tr>
                          <th style={thStyle}>User Role</th>
                          <th style={thStyle}>User Type</th>
                          <th style={thStyle}>User</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr>
                          <td>
                            <Select isMulti options={userRoleOptions}
                              value={userRoleOptions.filter(o => accessRow.user_roles.includes(o.value))}
                              onChange={sel => setAccessRow({ ...accessRow, user_roles: sel.map(s => s.value) })}
                              menuPortalTarget={document.body}
                              menuPosition="fixed"
                              styles={{ menuPortal: base => ({ ...base, zIndex: 10000 }) }}
                              placeholder="User Role" />
                          </td>
                          <td>
                            <Select isMulti options={userTypeOptions}
                              value={userTypeOptions.filter(o => accessRow.user_types.includes(o.value))}
                              onChange={sel => setAccessRow({ ...accessRow, user_types: sel.map(s => s.value) })}
                              menuPortalTarget={document.body}
                              menuPosition="fixed"
                              styles={{ menuPortal: base => ({ ...base, zIndex: 10000 }) }}
                              placeholder="User Type" />
                          </td>
                          <td>
                            <Select isMulti options={userOptions}
                              value={userOptions.filter(o => accessRow.users.includes(o.value))}
                              onChange={sel => setAccessRow({ ...accessRow, users: sel.map(s => s.value) })}
                              menuPortalTarget={document.body}
                              menuPosition="fixed"
                              styles={{ menuPortal: base => ({ ...base, zIndex: 10000 }) }}
                              placeholder="User" />
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* ARCHIVE DETAILS */}
                <div style={{ marginTop: 20 }}>
                  <h6 style={{ fontWeight: 600, textAlign: "center" }}>Archive Details</h6>
                  <div
                    ref={archiveScrollRef}
                    className={`${styles.modalTableWrapper} ${styles.archiveTableWrapper}`}
                    role="region"
                    aria-label="Archive details rows"
                    tabIndex={0}
                  >
                    <table className={`${styles.projectTable} ${styles.modalTable} ${styles.archiveTable}`}>
                      <thead>
                        <tr>
                          <th style={thStyle}>Date</th>
                          <th style={thStyle}>URL</th>
                          <th style={thStyle}>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {archiveRows.map((row, i) => (
                          <tr key={i}>
                            <td>
                              <input type="date" value={row.archive_date}
                                onChange={e => updateArchiveRow(i, "archive_date", e.target.value)}
                                style={{ width: "100%" }} />
                            </td>
                            <td>
                              <input type="text" placeholder="Archive URL" value={row.archive_url}
                                onChange={e => updateArchiveRow(i, "archive_url", e.target.value)}
                                style={{ width: "100%" }} />
                            </td>
                            <td>
                              <button type="button" className="btn btn-2 btn-outline-danger"
                                      aria-label={`Remove archive row ${i + 1}`}
                                      onClick={() => removeArchiveRow(i)}>
                                <MdOutlineDeleteSweep size={20} />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div style={{ marginTop: 8 }}>
                    <button type="button" className="btn btn-2 btn-primary" onClick={addArchiveRow}>
                      <BiListPlus size={18} /> Add Row
                    </button>
                  </div>
                </div>

                <div className="form-post-buttons" style={{ marginTop: 24 }}>
                  <button className="btn btn-primary" onClick={onSave}>{editRow ? "UPDATE" : "ADD"}</button>
                  <button className="btn btn-white" onClick={() => setShowModal(false)}>CANCEL</button>
                </div>
              </div>
            </div>
          </div>
        )}

      </div>

      {/* ══════════════════════════════════════════════════════════════════════
          FILTER CONFIG POPUP
      ════════════════════════════════════════════════════════════════════ */}
      {showFilterPopup && filterPopupRow && (
        <div className={styles.modalOverlay}>
          <div className={styles.modal} style={{ maxWidth: 680, width: "95%",
                                                  maxHeight: "90vh", overflowY: "auto" }}>

            {/* Popup Header */}
            <div className={styles.modalHeader} style={{ backgroundColor: HEADER_COLOR, color: "#fff" }}>
              <span>
                Filter Configuration — <strong>{filterPopupRow.dashboard_name}</strong>
                {!filterAskMode && filterPopupData.length > 0 && (
                  <span style={{ fontSize: 12, marginLeft: 8, opacity: 0.85 }}>
                    ({filterPopupData.length} filter{filterPopupData.length > 1 ? "s" : ""})
                  </span>
                )}
              </span>
              <span style={{ cursor: "pointer" }} onClick={closeFilterPopup}>✕</span>
            </div>

            <div className={styles.modalBody}>

              {/* ── ASK MODE: No existing filters — ask how many ─────────────── */}
              {filterAskMode ? (
                <div style={{ textAlign: "center", padding: "32px 20px" }}>
                  <div style={{ fontSize: 16, fontWeight: 600, color: HEADER_COLOR, marginBottom: 24 }}>
                    How many filters do you want to add?
                  </div>
                  <div style={{ display: "flex", alignItems: "center",
                                justifyContent: "center", gap: 16, flexWrap: "wrap" }}>
                    <select
                      value={filterAskCount}
                      onChange={e => setFilterAskCount(e.target.value)}
                      style={{ padding: "8px 16px", borderRadius: 6, border: `2px solid ${HEADER_COLOR}`,
                               fontSize: 15, color: HEADER_COLOR, fontWeight: 600,
                               cursor: "pointer", minWidth: 100 }}
                    >
                      <option value="">Select</option>
                      {[1, 2, 3, 4, 5].map(n => (
                        <option key={n} value={n}>{n} filter{n > 1 ? "s" : ""}</option>
                      ))}
                    </select>
                    <button
                      className="btn btn-primary"
                      onClick={confirmFilterCount}
                      disabled={!filterAskCount}
                      style={{ padding: "8px 24px" }}
                    >
                      Proceed →
                    </button>
                  </div>
                </div>
              ) : (
                /* ── FILTER SECTIONS ─────────────────────────────────────────── */
                <>
                  {filterPopupData.map((filter, i) => (
                    <div key={i} style={{
                      border: "1px solid #dde3f0",
                      borderLeft: `4px solid ${HEADER_COLOR}`,
                      borderRadius: 8,
                      padding: "16px 18px",
                      marginBottom: 16,
                      backgroundColor: i % 2 === 0 ? "#f8f9fc" : "#fff",
                      position: "relative"
                    }}>
                      {/* Filter number + remove button */}
                      <div style={{ display: "flex", justifyContent: "space-between",
                                    alignItems: "center", marginBottom: 14 }}>
                        <span style={{ fontWeight: 700, color: HEADER_COLOR, fontSize: 14 }}>
                          Filter {i + 1}
                        </span>
                        {filterPopupData.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeFilterSection(i)}
                            style={{ background: "none", border: "none", cursor: "pointer",
                                     color: "#e74c3c", fontSize: 18, padding: 0, lineHeight: 1 }}
                            title="Remove this filter"
                          >
                            ✕
                          </button>
                        )}
                      </div>

                      <div className="form-row">

                        {/* Filter Name */}
                        <div className="form-field">
                          <label>Filter Name <span className="red">*</span></label>
                          <input
                            //placeholder={`Enter filter ${i + 1} name`}
                            value={filter.name}
                            onChange={e => updateFilterField(i, "name", e.target.value)}
                          />
                        </div>

                        {/* Query Type */}
                        <div className="form-field">
                          <label>Query Type <span className="red">*</span></label>
                          <div style={{ display: "flex", gap: 24, marginTop: 8 }}>
                            {["Static", "Dynamic"].map(qt => (
                              <label key={qt} style={{ display: "flex", alignItems: "center",
                                                        gap: 7, cursor: "pointer", fontWeight: 500, fontSize: 14 }}>
                                <input type="radio"
                                  name={`queryType_${filterPopupRow.dashboard_id}_${i}`}
                                  value={qt}
                                  checked={filter.queryType === qt}
                                  onChange={() => updateFilterField(i, "queryType", qt)}
                                  style={{ accentColor: HEADER_COLOR, width: 15, height: 15 }} />
                                {qt}
                              </label>
                            ))}
                          </div>
                        </div>

                        {/* URL / Query */}
                        <div className="form-field" style={{ gridColumn: "1 / -1", width: "100%" }}>
                          <label>
                            {filter.queryType === "Static" ? "Static value EX:" : "Query"}
                            <span style={{ fontSize: 11, color: "#888", marginLeft: 6, fontWeight: 400 }}>
                              ({filter.queryType === "Static" ? "SELECT 'Yes' UNION SELECT 'No(Inplace of yes/NO give original filter value)'" : "Enter a dynamic SQL / query string"})
                            </span>
                          </label>
                          <textarea rows={3}
                            value={filter.query}
                            onChange={e => updateFilterField(i, "query", e.target.value)}
                            style={{ width: "100%", resize: "vertical", padding: "8px 10px",
                                     border: "1px solid #ccc", borderRadius: 4,
                                     fontFamily: filter.queryType === "Dynamic" ? "'Courier New', monospace" : "inherit",
                                     fontSize: 13, lineHeight: 1.5, marginTop: 4, boxSizing: "border-box" }} />
                        </div>

                      </div>
                    </div>
                  ))}

                  {/* "+" Add another filter section */}
                  <div style={{ textAlign: "center", margin: "8px 0 20px" }}>
                    <button
                      type="button"
                      onClick={addFilterSection}
                      style={{ display: "inline-flex", alignItems: "center", gap: 6,
                               padding: "8px 20px", borderRadius: 6, cursor: "pointer",
                               border: `2px dashed ${HEADER_COLOR}`, background: "transparent",
                               color: HEADER_COLOR, fontWeight: 600, fontSize: 14,
                               transition: "background 0.2s" }}
                    >
                      <span style={{ fontSize: 20, lineHeight: 1 }}>+</span>
                      Add Another Filter
                    </button>
                  </div>

                  {/* Save / Cancel */}
                  <div className="form-post-buttons" style={{ marginTop: 4 }}>
                    <button className="btn btn-primary" onClick={saveFilterConfig} disabled={filterSaving}>
                      {filterSaving ? "SAVING..." : "SAVE FILTERS"}
                    </button>
                    <button className="btn btn-white" onClick={closeFilterPopup} disabled={filterSaving}>
                      CANCEL
                    </button>
                  </div>
                </>
              )}

            </div>
          </div>
        </div>
      )}

    </div>
  );
}
