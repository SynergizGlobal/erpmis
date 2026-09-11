import React, { useEffect, useMemo, useState } from "react";
import { format, startOfDay } from "date-fns";
import DatePicker from "react-datepicker";
import { FaEye, FaFilter, FaSearch } from "react-icons/fa";
import { useNavigate } from "react-router-dom";
import "react-datepicker/dist/react-datepicker.css";
import NcrStatusBadge from "./NcrStatusBadge";
import {
  formatDisplayDate,
  NCR_OBSERVATIONS
} from "./ncrObservations.data";
import styles from "./NcrObservations.module.css";

const STATUS_OPTIONS = ["Open", "Action Submitted", "Returned", "Closed", "Overdue"];
const TYPE_OPTIONS = ["NCR", "Observation"];

const uniqueSorted = (values) => [...new Set(values)].sort((a, b) => a.localeCompare(b));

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
  const [startDate, endDate] = dateRange;

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchQuery(searchInput.trim());
      setCurrentPage(1);
    }, 400);

    return () => clearTimeout(timer);
  }, [searchInput]);

  const projectOptions = useMemo(
    () => uniqueSorted(NCR_OBSERVATIONS.map((record) => record.project)),
    []
  );

  const sectionOptions = useMemo(
    () =>
      uniqueSorted(
        NCR_OBSERVATIONS.filter(
          (record) => !projectFilter || record.project === projectFilter
        ).map((record) => record.section)
      ),
    [projectFilter]
  );

  const contractOptions = useMemo(
    () =>
      uniqueSorted(
        NCR_OBSERVATIONS.filter(
          (record) =>
            (!projectFilter || record.project === projectFilter) &&
            (!sectionFilter || record.section === sectionFilter)
        ).map((record) => record.contract)
      ),
    [projectFilter, sectionFilter]
  );

  const filteredRecords = useMemo(() => {
    const normalizedSearch = searchQuery.toLowerCase();
    const startKey = startDate ? format(startOfDay(startDate), "yyyy-MM-dd") : "";
    const endKey = endDate ? format(startOfDay(endDate), "yyyy-MM-dd") : "";
    const hasCompleteRange = Boolean(startKey && endKey);

    return NCR_OBSERVATIONS.filter((record) => {
      const reference = `${record.materialName} (${record.materialReceiptId})`;
      const searchableValues = [
        record.id,
        record.type,
        formatDisplayDate(record.dateRaised),
        record.project,
        record.contract,
        record.source,
        reference,
        record.severity,
        record.pendingWith,
        record.status
      ];

      return (
        (!projectFilter || record.project === projectFilter) &&
        (!sectionFilter || record.section === sectionFilter) &&
        (!contractFilter || record.contract === contractFilter) &&
        (!typeFilter || record.type === typeFilter) &&
        (!statusFilter || record.status === statusFilter) &&
        (!hasCompleteRange ||
          (record.dateRaised >= startKey && record.dateRaised <= endKey)) &&
        (!normalizedSearch ||
          searchableValues.some((value) =>
            String(value).toLowerCase().includes(normalizedSearch)
          ))
      );
    });
  }, [
    contractFilter,
    endDate,
    projectFilter,
    searchQuery,
    sectionFilter,
    startDate,
    statusFilter,
    typeFilter
  ]);

  const totalPages = Math.ceil(filteredRecords.length / itemsPerPage);
  const safeCurrentPage = Math.min(currentPage, totalPages || 1);
  const startIndex = (safeCurrentPage - 1) * itemsPerPage;
  const paginatedRecords = filteredRecords.slice(startIndex, startIndex + itemsPerPage);
  const paginationItems = getPaginationItems(totalPages, safeCurrentPage);

  const resetPage = () => setCurrentPage(1);

  const handleProjectChange = (event) => {
    setProjectFilter(event.target.value);
    setSectionFilter("");
    setContractFilter("");
    resetPage();
  };

  const handleSectionChange = (event) => {
    setSectionFilter(event.target.value);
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
      Minor: styles.severityMinor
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
              {projectOptions.map((project) => <option key={project} value={project}>{project}</option>)}
            </select>
          </div>

          <div className="filterOptions">
            <label htmlFor="ncr-section-filter">Section</label>
            <select id="ncr-section-filter" value={sectionFilter} onChange={handleSectionChange}>
              <option value="">All Sections</option>
              {sectionOptions.map((section) => <option key={section} value={section}>{section}</option>)}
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
            >
              <option value="">All Contracts</option>
              {contractOptions.map((contract) => <option key={contract} value={contract}>{contract}</option>)}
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
              {TYPE_OPTIONS.map((type) => <option key={type} value={type}>{type}</option>)}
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
              {STATUS_OPTIONS.map((status) => <option key={status} value={status}>{status}</option>)}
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
                <th>Pending With</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {paginatedRecords.length > 0 ? (
                paginatedRecords.map((record) => (
                  <tr key={record.id}>
                    <td><span className={styles.recordId}>{record.id}</span></td>
                    <td>
                      <span className={`${styles.tag} ${record.type === "NCR" ? styles.typeNcr : styles.typeObservation}`}>
                        {record.type}
                      </span>
                    </td>
                    <td>{formatDisplayDate(record.dateRaised)}</td>
                    <td>{record.project}</td>
                    <td className={styles.contractCell}>{record.contract}</td>
                    <td>{record.source}</td>
                    <td className={styles.referenceCell}>{record.materialName} ({record.materialReceiptId})</td>
                    <td><span className={`${styles.tag} ${severityClass(record.severity)}`}>{record.severity}</span></td>
                    <td>{record.pendingWith}</td>
                    <td><NcrStatusBadge status={record.status} /></td>
                    <td className={styles.actionCell}>
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-primary"
                        onClick={() =>
                          navigate(
                            `/updateforms/ncr-observations/${encodeURIComponent(record.id)}`
                          )
                        }
                        title={`View ${record.type} details`}
                        aria-label={`View ${record.type} ${record.id} details`}
                      >
                        <FaEye aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr><td colSpan="11" className={styles.noRecords}>No NCRs or Observations found</td></tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="paginationRow">
          <div className="entryCount">
            Showing {filteredRecords.length === 0 ? 0 : startIndex + 1}–{Math.min(startIndex + itemsPerPage, filteredRecords.length)} of {filteredRecords.length} entries
          </div>
          <div className="pagination" aria-label="NCR and Observation pagination">
            <button
              type="button"
              className="pageBtn"
              disabled={safeCurrentPage === 1}
              onClick={() => setCurrentPage(safeCurrentPage - 1)}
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
                  className={`pageBtn ${item === safeCurrentPage ? styles.activePage : ""}`}
                  onClick={() => setCurrentPage(item)}
                  aria-current={item === safeCurrentPage ? "page" : undefined}
                  aria-label={`Page ${item}`}
                >
                  {item}
                </button>
              )
            )}
            <button
              type="button"
              className="pageBtn"
              disabled={safeCurrentPage === totalPages || totalPages === 0}
              onClick={() => setCurrentPage(safeCurrentPage + 1)}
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
