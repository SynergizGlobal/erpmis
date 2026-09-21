import React, { useCallback, useEffect, useState } from "react";
import { format, startOfDay } from "date-fns";
import DatePicker from "react-datepicker";
import { FaEye, FaFilter, FaSearch } from "react-icons/fa";
import { useNavigate } from "react-router-dom";
import "react-datepicker/dist/react-datepicker.css";
import NcrStatusBadge from "./NcrStatusBadge";
import { searchNcrObservations } from "../../../api/qualityTestApi";
import api from "../../../api/axiosInstance";
import { API_BASE_URL } from "../../../config";
import styles from "./NcrObservations.module.css";

// Display labels shown to the user; mapped to/from the backend's real enum
// values (NcrType: NCR / OBSERVATION, NcrStatus: OPEN / ACTION_SUBMITTED /
// RETURNED / CLOSED — there is no stored "OVERDUE" status; it's a computed
// flag on the entity based on targetClosureDate, so it's handled separately
// below rather than sent as a status filter value).
const TYPE_OPTIONS = ["NCR", "Observation"];
const STATUS_OPTIONS = ["Open", "Action Submitted", "Returned", "Closed", "Overdue"];

const TYPE_TO_BACKEND = { NCR: "NCR", Observation: "OBSERVATION" };
const STATUS_TO_BACKEND = {
  Open: "OPEN",
  "Action Submitted": "ACTION_SUBMITTED",
  Returned: "RETURNED",
  Closed: "CLOSED",
};
const STATUS_TO_DISPLAY = {
  OPEN: "Open",
  ACTION_SUBMITTED: "Action Submitted",
  RETURNED: "Returned",
  CLOSED: "Closed",
};
const SEVERITY_TO_DISPLAY = {
  CRITICAL: "Critical",
  MAJOR: "Major",
  MODERATE: "Moderate",
  MINOR: "Minor",
};

// Same [yyyy, m, d] array-from-Jackson issue handled elsewhere in this app.
function formatDisplayDate(value) {
  if (!value) return "—";
  if (Array.isArray(value)) {
    const [y, m, d] = value;
    return `${String(d).padStart(2, "0")}-${String(m).padStart(2, "0")}-${y}`;
  }
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}/.test(value)) {
    const [y, m, d] = value.slice(0, 10).split("-");
    return `${d}-${m}-${y}`;
  }
  return value;
}

function toDateKey(value) {
  if (!value) return "";
  if (Array.isArray(value)) {
    const [y, m, d] = value;
    return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  }
  return String(value).slice(0, 10);
}

// NcrObservation.isOverdue() on the backend: targetClosureDate passed while
// status is still OPEN or RETURNED. Recomputed client-side since the list
// endpoint may or may not include a precomputed "overdue" boolean.
function isOverdue(record) {
  if (typeof record.overdue === "boolean") return record.overdue;
  const closureKey = toDateKey(record.targetClosureDate);
  if (!closureKey) return false;
  const today = format(startOfDay(new Date()), "yyyy-MM-dd");
  return closureKey < today && (record.status === "OPEN" || record.status === "RETURNED");
}

const getPaginationItems = (totalPages, currentPage) =>
  Array.from({ length: totalPages }, (_, index) => index + 1)
    .filter(
      (page) =>
        page <= 2 ||
        page > totalPages - 2 ||
        (page >= currentPage - 1 && page <= currentPage + 1)
    )
    .reduce((items, page, index, pages) => {
      if (index > 0 && page - pages[index - 1] > 1) items.push("ellipsis");
      items.push(page);
      return items;
    }, []);

export default function NcrObservations() {
  const navigate = useNavigate();

  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  // Project dropdown is fetched globally (unfiltered), so it doubles as an
  // id -> name lookup for the Project column below. Section/Contract
  // dropdowns only load for the selected project (same real endpoints used
  // in QualityTestRegister.jsx / MaterialReceiptsForm.jsx), so there's no
  // equivalent global lookup for Contract — that column shows the raw
  // contract code until/unless the backend's NCR DTO is enriched with a
  // resolved contract name.
  const [projectOptions, setProjectOptions] = useState([]);
  const [sectionOptions, setSectionOptions] = useState([]);
  const [contractOptions, setContractOptions] = useState([]);

  const [projectFilter, setProjectFilter] = useState("");
  const [sectionFilter, setSectionFilter] = useState("");
  const [contractFilter, setContractFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [dateRange, setDateRange] = useState([null, null]);
  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [totalRecords, setTotalRecords] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [startDate, endDate] = dateRange;

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchQuery(searchInput.trim());
      setCurrentPage(1);
    }, 400);

    return () => clearTimeout(timer);
  }, [searchInput]);

  // ---- Dropdown data ----

  useEffect(() => {
    api
      .get(`${API_BASE_URL}/material-receipt/dropdown-projects`)
      .then((res) => {
        if (res.data.success) setProjectOptions(res.data.data ?? []);
      })
      .catch((err) => console.error("Error loading projects:", err));
  }, []);

  useEffect(() => {
    if (!projectFilter) {
      setSectionOptions([]);
      setContractOptions([]);
      return;
    }
    api
      .get(`${API_BASE_URL}/material-receipt/dropdown-sections`, { params: { projectIdFk: projectFilter } })
      .then((res) => {
        if (res.data.success) setSectionOptions(res.data.data ?? []);
      })
      .catch((err) => console.error("Error loading sections:", err));

    api
      .get(`${API_BASE_URL}/material-receipt/dropdown-contracts`, { params: { projectIdFk: projectFilter } })
      .then((res) => {
        if (res.data.success) setContractOptions(res.data.data ?? []);
      })
      .catch((err) => console.error("Error loading contracts:", err));
  }, [projectFilter]);

  const projectNameById = React.useMemo(() => {
    const map = new Map();
    projectOptions.forEach((p) => map.set(String(p.projectIdFk ?? p.id), p.projectName ?? p.name));
    return map;
  }, [projectOptions]);

  // ---- Records ----

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await searchNcrObservations({
        projectId: projectFilter || undefined,
        sectionId: sectionFilter || undefined,
        contractId: contractFilter || undefined,
        ncrType: typeFilter ? TYPE_TO_BACKEND[typeFilter] : undefined,
        // "Overdue" isn't a real backend status — see isOverdue() above —
        // so it's deliberately not sent as a filter; overdue rows are
        // filtered client-side after fetching (see filteredForOverdue below).
        status: statusFilter && statusFilter !== "Overdue" ? STATUS_TO_BACKEND[statusFilter] : undefined,
        dateFrom: startDate ? format(startOfDay(startDate), "yyyy-MM-dd") : undefined,
        dateTo: endDate ? format(startOfDay(endDate), "yyyy-MM-dd") : undefined,
        q: searchQuery || undefined,
        page: currentPage - 1,
        size: itemsPerPage,
      });

      // Defensive: handle either a plain array (no pagination info) or the
      // {data, totalPages, totalRecords} envelope used by the Test
      // Obligation search endpoint — whichever this one actually returns.
      if (Array.isArray(data)) {
        setRecords(data);
        setTotalRecords(data.length);
        setTotalPages(1);
      } else {
        setRecords(data?.data ?? []);
        setTotalRecords(data?.totalRecords ?? 0);
        setTotalPages(data?.totalPages ?? 0);
      }
    } catch (err) {
      console.error("Failed to load NCR/Observations:", err);
      setLoadError(err?.response?.data?.message || "Failed to load NCRs / Observations.");
      setRecords([]);
      setTotalRecords(0);
      setTotalPages(0);
    } finally {
      setLoading(false);
    }
  }, [
    projectFilter,
    sectionFilter,
    contractFilter,
    typeFilter,
    statusFilter,
    startDate,
    endDate,
    searchQuery,
    currentPage,
    itemsPerPage,
  ]);

  useEffect(() => {
    loadRecords();
  }, [loadRecords]);

  // Only actually filters when "Overdue" is selected and the backend didn't
  // already do it for us; otherwise a no-op pass-through.
  const displayedRecords =
    statusFilter === "Overdue" ? records.filter(isOverdue) : records;

  const startIndex = totalRecords === 0 ? 0 : (currentPage - 1) * itemsPerPage;
  const paginationItems = getPaginationItems(totalPages, currentPage);

  const resetPage = () => setCurrentPage(1);

  const handleProjectChange = (event) => {
    setProjectFilter(event.target.value);
    setSectionFilter("");
    setContractFilter("");
    resetPage();
  };

  const handleClearFilters = () => {
    setProjectFilter("");
    setSectionFilter("");
    setContractFilter("");
    setTypeFilter("");
    setStatusFilter("");
    setDateRange([null, null]);
    setSearchInput("");
    setSearchQuery("");
    resetPage();
  };

  const submitSearch = () => {
    setSearchQuery(searchInput.trim());
    resetPage();
  };

  const severityClass = (severity) =>
    ({
      Critical: styles.severityCritical,
      Major: styles.severityMajor,
      Moderate: styles.severityModerate,
      Minor: styles.severityMinor,
    })[severity];

  return (
    <div className={styles.container}>
      <div className={`pageHeading ${styles.heading}`}>
        <h2>NCR / Observations</h2>
      </div>

      <div className="innerPage">
        <div className="filterRow">
          <div className="filterOptions">
            <label htmlFor="ncr-project-filter">Project</label>
            <select id="ncr-project-filter" value={projectFilter} onChange={handleProjectChange}>
              <option value="">All Projects</option>
              {projectOptions.map((p) => (
                <option key={p.projectIdFk ?? p.id} value={p.projectIdFk ?? p.id}>
                  {p.projectName ?? p.name}
                </option>
              ))}
            </select>
          </div>

          <div className="filterOptions">
            <label htmlFor="ncr-section-filter">Section</label>
            <select
              id="ncr-section-filter"
              value={sectionFilter}
              onChange={(event) => {
                setSectionFilter(event.target.value);
                resetPage();
              }}
              disabled={!projectFilter}
            >
              <option value="">All Sections</option>
              {sectionOptions.map((s) => (
                <option key={s.section_id ?? s.id} value={s.section_id ?? s.id}>
                  {s.section_name ?? s.name}
                </option>
              ))}
            </select>
          </div>

          <div className="filterOptions">
            <label htmlFor="ncr-contract-filter">Contract</label>
            <select
              id="ncr-contract-filter"
              value={contractFilter}
              onChange={(event) => {
                setContractFilter(event.target.value);
                resetPage();
              }}
              disabled={!projectFilter}
            >
              <option value="">All Contracts</option>
              {contractOptions.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="filterOptions">
            <label htmlFor="ncr-type-filter">Type</label>
            <select
              id="ncr-type-filter"
              value={typeFilter}
              onChange={(event) => {
                setTypeFilter(event.target.value);
                resetPage();
              }}
            >
              <option value="">All Types</option>
              {TYPE_OPTIONS.map((type) => (
                <option key={type} value={type}>{type}</option>
              ))}
            </select>
          </div>

          <div className="filterOptions">
            <label htmlFor="ncr-status-filter">Status</label>
            <select
              id="ncr-status-filter"
              value={statusFilter}
              onChange={(event) => {
                setStatusFilter(event.target.value);
                resetPage();
              }}
            >
              <option value="">All Statuses</option>
              {STATUS_OPTIONS.map((status) => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>

          <div className={`filterOptions ${styles.dateRangeFilter}`}>
            <label htmlFor="ncr-date-range">Date Raised</label>
            <DatePicker
              id="ncr-date-range"
              selected={startDate}
              startDate={startDate}
              endDate={endDate}
              onChange={(range) => {
                setDateRange(range);
                resetPage();
              }}
              selectsRange
              allowSameDay
              swapRange
              maxDate={startOfDay(new Date())}
              dateFormat="dd-MM-yyyy"
              rangeSeparator=" – "
              placeholderText="dd-mm-yyyy – dd-mm-yyyy"
              isClearable
              autoComplete="off"
              wrapperClassName={styles.datePickerWrapper}
              className={styles.dateRangeInput}
            />
            {startDate && !endDate && (
              <span className={styles.dateRangeHint} aria-live="polite">
                Select an end date to apply the filter.
              </span>
            )}
          </div>

          <button type="button" className="btn btn-2 btn-primary" onClick={handleClearFilters}>
            <FaFilter aria-hidden="true" />
            <span>Clear</span>
          </button>
        </div>

        <div className="searchBar">
          <div className="showEntriesCount">
            <label htmlFor="ncr-page-size">Show</label>
            <select
              id="ncr-page-size"
              value={itemsPerPage}
              onChange={(event) => {
                setItemsPerPage(Number(event.target.value));
                resetPage();
              }}
            >
              {[5, 10, 20, 50, 100].map((size) => <option key={size} value={size}>{size}</option>)}
            </select>
            <span>entries</span>
          </div>

          <div className={styles.searchBox}>
            <label className={styles.visuallyHidden} htmlFor="ncr-search">Search NCRs and Observations</label>
            <input
              id="ncr-search"
              type="text"
              placeholder="Search NCR/Observation ID, reference..."
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") submitSearch();
              }}
            />
            <button
              type="button"
              className="transparent-btn search-btn"
              onClick={submitSearch}
              aria-label="Search NCRs and Observations"
            >
              <FaSearch aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="table-responsive" style={{ overflowX: "auto", maxWidth: "100%" }}>
          <table className={styles.projectTable}>
            <thead>
              <tr>
                <th>NCR/Observation ID</th>
                <th>Type</th>
                <th>Date Raised</th>
                <th>Project</th>
                <th>Contract</th>
                <th>Source</th>
                <th>Reference</th>
                <th>Severity</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="10" className={styles.noRecords}>Loading…</td></tr>
              ) : loadError ? (
                <tr><td colSpan="10" className={styles.noRecords}>{loadError}</td></tr>
              ) : displayedRecords.length > 0 ? (
                displayedRecords.map((record) => {
                  const displayStatus = STATUS_TO_DISPLAY[record.status] || record.status;
                  const displaySeverity = SEVERITY_TO_DISPLAY[record.severity] || record.severity;
                  const displayType = record.ncrType === "OBSERVATION" ? "Observation" : "NCR";
                  const projectName = projectNameById.get(String(record.projectId)) || record.projectId;
                  // NOTE: no confirmed materialName/testName field on the
                  // search DTO — showing the raw source reference instead
                  // of a resolved "Material (Receipt ID)" label until the
                  // backend enriches this (same gap as NcrObservationDetails).
                  const reference = record.materialReceiptId
                    ? `Receipt: ${record.materialReceiptId}`
                    : record.testObligationId
                    ? `Test Obligation #${record.testObligationId}`
                    : "—";

                  return (
                    <tr key={record.id}>
                      <td><span className={styles.recordId}>{record.ncrCode}</span></td>
                      <td>
                        <span className={`${styles.tag} ${displayType === "NCR" ? styles.typeNcr : styles.typeObservation}`}>
                          {displayType}
                        </span>
                      </td>
                      <td>{formatDisplayDate(record.raisedDate)}</td>
                      <td>{projectName}</td>
                      <td className={styles.contractCell}>{record.contractId}</td>
                      <td>{record.sourceType?.replace(/_/g, " ") || "—"}</td>
                      <td className={styles.referenceCell}>{reference}</td>
                      <td><span className={`${styles.tag} ${severityClass(displaySeverity)}`}>{displaySeverity}</span></td>
                      <td>
                        <NcrStatusBadge status={isOverdue(record) ? "Overdue" : displayStatus} />
                      </td>
                      <td className={styles.actionCell}>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-primary"
                          onClick={() =>
                            navigate(`/updateforms/ncr-observations/${encodeURIComponent(record.id)}`)
                          }
                          title={`View ${displayType} details`}
                          aria-label={`View ${displayType} ${record.ncrCode} details`}
                        >
                          <FaEye aria-hidden="true" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr><td colSpan="10" className={styles.noRecords}>No NCRs or Observations found</td></tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="paginationRow">
          <div className="entryCount">
            Showing {totalRecords === 0 ? 0 : startIndex + 1}–{Math.min(currentPage * itemsPerPage, totalRecords)} of {totalRecords} entries
          </div>
          <div className="pagination" aria-label="NCR and Observation pagination">
            <button
              type="button"
              className="pageBtn"
              disabled={currentPage === 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              aria-label="Previous page"
            >
              ‹
            </button>
            {paginationItems.map((item, index) =>
              item === "ellipsis" ? (
                <span key={`ellipsis-${index}`} className={styles.ellipsis}>…</span>
              ) : (
                <button
                  type="button"
                  key={item}
                  className={`pageBtn ${item === currentPage ? styles.activePage : ""}`}
                  onClick={() => setCurrentPage(item)}
                  aria-current={item === currentPage ? "page" : undefined}
                  aria-label={`Page ${item}`}
                >
                  {item}
                </button>
              )
            )}
            <button
              type="button"
              className="pageBtn"
              disabled={currentPage === totalPages || totalPages === 0}
              onClick={() => setCurrentPage((p) => p + 1)}
              aria-label="Next page"
            >
              ›
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}