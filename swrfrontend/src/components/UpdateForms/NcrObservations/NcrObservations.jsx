import React, { useEffect, useMemo, useState } from "react";
import { format, startOfDay } from "date-fns";
import DatePicker from "react-datepicker";
import { FaEye, FaFilter, FaSearch } from "react-icons/fa";
import "react-datepicker/dist/react-datepicker.css";
import styles from "./NcrObservations.module.css";

const NCR_OBSERVATIONS = [
  {
    id: "NCR-2026-00045",
    type: "NCR",
    dateRaised: "2026-09-08",
    project: "Doubling Hospet–Hubballi",
    section: "Hospet–Hubballi",
    contract: "SWR/HSPL-HB/CIVIL/01",
    source: "Quality Test",
    materialName: "Borrow Soil",
    materialReceiptId: "MR-2026-00045",
    severity: "Critical",
    pendingWith: "Contractor",
    status: "Open"
  },
  {
    id: "OBS-2026-00044",
    type: "Observation",
    dateRaised: "2026-09-07",
    project: "Doubling Hospet–Hubballi",
    section: "Hospet–Hubballi",
    contract: "SWR/HSPL-HB/CIVIL/01",
    source: "Quality Test",
    materialName: "Cement",
    materialReceiptId: "MR-2026-00044",
    severity: "Minor",
    pendingWith: "Engineer",
    status: "Action Submitted"
  },
  {
    id: "NCR-2026-00043",
    type: "NCR",
    dateRaised: "2026-09-06",
    project: "Ballari–Chikjajur",
    section: "Ballari–Chikjajur",
    contract: "SWR/BLR-CKJ/CIVIL/02",
    source: "Quality Test",
    materialName: "M-Sand",
    materialReceiptId: "MR-2026-00043",
    severity: "Major",
    pendingWith: "Contractor",
    status: "Returned"
  },
  {
    id: "OBS-2026-00042",
    type: "Observation",
    dateRaised: "2026-09-05",
    project: "Davanagere–Harihar",
    section: "Davanagere–Harihar",
    contract: "SWR/DVG-HR/CIVIL/03",
    source: "Quality Test",
    materialName: "PCC",
    materialReceiptId: "MR-2026-00042",
    severity: "Moderate",
    pendingWith: "—",
    status: "Closed"
  },
  {
    id: "NCR-2026-00041",
    type: "NCR",
    dateRaised: "2026-09-04",
    project: "Chitradurga–Hosadurga",
    section: "Chitradurga–Hosadurga",
    contract: "SWR/CHD-HDG/CIVIL/04",
    source: "Quality Test",
    materialName: "Concrete",
    materialReceiptId: "MR-2026-00041",
    severity: "Major",
    pendingWith: "Contractor",
    status: "Overdue"
  },
  {
    id: "NCR-2026-00040",
    type: "NCR",
    dateRaised: "2026-09-03",
    project: "Tumakuru–Kadur",
    section: "Tumakuru–Kadur",
    contract: "SWR/TMK-KDR/CIVIL/05",
    source: "Quality Test",
    materialName: "Steel",
    materialReceiptId: "MR-2026-00040",
    severity: "Moderate",
    pendingWith: "Contractor",
    status: "Open"
  },
  {
    id: "OBS-2026-00039",
    type: "Observation",
    dateRaised: "2026-09-02",
    project: "Doubling Hospet–Hubballi",
    section: "Hubballi Yard",
    contract: "SWR/HSPL-HB/CIVIL/02",
    source: "Quality Test",
    materialName: "Fly Ash",
    materialReceiptId: "MR-2026-00039",
    severity: "Minor",
    pendingWith: "—",
    status: "Closed"
  },
  {
    id: "NCR-2026-00038",
    type: "NCR",
    dateRaised: "2026-09-01",
    project: "Ballari–Chikjajur",
    section: "Ballari–Chikjajur",
    contract: "SWR/BLR-CKJ/CIVIL/02",
    source: "Quality Test",
    materialName: "Borrow Soil",
    materialReceiptId: "MR-2026-00038",
    severity: "Minor",
    pendingWith: "Engineer",
    status: "Action Submitted"
  },
  {
    id: "OBS-2026-00037",
    type: "Observation",
    dateRaised: "2026-08-31",
    project: "Davanagere–Harihar",
    section: "Harihar Yard",
    contract: "SWR/DVG-HR/CIVIL/03",
    source: "Quality Test",
    materialName: "Water",
    materialReceiptId: "MR-2026-00037",
    severity: "Moderate",
    pendingWith: "Contractor",
    status: "Returned"
  },
  {
    id: "NCR-2026-00036",
    type: "NCR",
    dateRaised: "2026-08-30",
    project: "Chitradurga–Hosadurga",
    section: "Chitradurga–Hosadurga",
    contract: "SWR/CHD-HDG/CIVIL/04",
    source: "Quality Test",
    materialName: "Bitumen",
    materialReceiptId: "MR-2026-00036",
    severity: "Critical",
    pendingWith: "Contractor",
    status: "Overdue"
  },
  {
    id: "NCR-2026-00035",
    type: "NCR",
    dateRaised: "2026-08-29",
    project: "Tumakuru–Kadur",
    section: "Tumakuru–Kadur",
    contract: "SWR/TMK-KDR/CIVIL/05",
    source: "Quality Test",
    materialName: "GSB",
    materialReceiptId: "MR-2026-00035",
    severity: "Major",
    pendingWith: "—",
    status: "Closed"
  },
  {
    id: "OBS-2026-00034",
    type: "Observation",
    dateRaised: "2026-08-28",
    project: "Doubling Hospet–Hubballi",
    section: "Hubballi Yard",
    contract: "SWR/HSPL-HB/CIVIL/02",
    source: "Quality Test",
    materialName: "Aggregate",
    materialReceiptId: "MR-2026-00034",
    severity: "Minor",
    pendingWith: "Contractor",
    status: "Open"
  },
  {
    id: "NCR-2026-00033",
    type: "NCR",
    dateRaised: "2026-08-27",
    project: "Ballari–Chikjajur",
    section: "Chikjajur Yard",
    contract: "SWR/BLR-CKJ/CIVIL/03",
    source: "Quality Test",
    materialName: "Cement",
    materialReceiptId: "MR-2026-00033",
    severity: "Moderate",
    pendingWith: "Engineer",
    status: "Action Submitted"
  },
  {
    id: "OBS-2026-00032",
    type: "Observation",
    dateRaised: "2026-08-26",
    project: "Davanagere–Harihar",
    section: "Davanagere–Harihar",
    contract: "SWR/DVG-HR/CIVIL/03",
    source: "Quality Test",
    materialName: "M-Sand",
    materialReceiptId: "MR-2026-00032",
    severity: "Moderate",
    pendingWith: "Contractor",
    status: "Overdue"
  }
];

const STATUS_OPTIONS = ["Open", "Action Submitted", "Returned", "Closed", "Overdue"];
const TYPE_OPTIONS = ["NCR", "Observation"];

const uniqueSorted = (values) => [...new Set(values)].sort((a, b) => a.localeCompare(b));

const displayDate = (isoDate) => {
  const [year, month, day] = isoDate.split("-");
  return `${day}-${month}-${year}`;
};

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
        displayDate(record.dateRaised),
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

  const statusClass = (status) =>
    ({
      Open: styles.statusOpen,
      "Action Submitted": styles.statusActionSubmitted,
      Returned: styles.statusReturned,
      Closed: styles.statusClosed,
      Overdue: styles.statusOverdue
    })[status];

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
                    <td>{displayDate(record.dateRaised)}</td>
                    <td>{record.project}</td>
                    <td className={styles.contractCell}>{record.contract}</td>
                    <td>{record.source}</td>
                    <td className={styles.referenceCell}>{record.materialName} ({record.materialReceiptId})</td>
                    <td><span className={`${styles.tag} ${severityClass(record.severity)}`}>{record.severity}</span></td>
                    <td>{record.pendingWith}</td>
                    <td><span className={`${styles.statusTag} ${statusClass(record.status)}`}>{record.status}</span></td>
                    <td className={styles.actionCell}>
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-primary"
                        aria-disabled="true"
                        title="View details — not available yet"
                        aria-label={`View ${record.id} details — not available yet`}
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
