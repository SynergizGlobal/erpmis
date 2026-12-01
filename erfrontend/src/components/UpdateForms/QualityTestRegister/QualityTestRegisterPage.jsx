import React, { useCallback, useEffect, useState } from "react";
import { FaSearch, FaFilter, FaEye } from "react-icons/fa";
import { CirclePlus } from "lucide-react";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import styles from "./QualityTestRegister.module.css";
import { Outlet, useLocation } from "react-router-dom";
import CreateTestObligationModal from "./CreateTestObligationModal";
import TestObligationDetailsModal from "./TestObligationDetailsModal";
import TraceabilityViewer from "./TraceabilityViewer";
import ContractorTestResultModal from "./ContractorTestResultModal";
import CubeStagesModal from "./CubeStagesModal";
import { getTestObligationDetail } from "../../../api/qualityTestApi";
import EngineerTestReviewModal from "./EngineerTestReviewModal";
import { searchTestObligations } from "../../../api/qualityTestApi";
import api from "../../../api/axiosInstance";
import { API_BASE_URL } from "../../../config";

const TEST_STATUS_OPTIONS = [
  { value: "ALL", label: "All" },
  { value: "PENDING", label: "Pending" },
  { value: "SUBMITTED", label: "Submitted" },
  { value: "APPROVED", label: "Approved" },
  { value: "RETURNED", label: "Returned" },
  { value: "NCR_RAISED", label: "NCR Raised" },
];

// Handles a date coming back as [yyyy, m, d] (Jackson LocalDate serialized
// as an array — JavaTimeModule not registered on the backend) OR as a
// proper "yyyy-MM-dd" string once that's fixed. Same pattern already used
// for delivery_date in MaterialReceipts.jsx.
function formatDate(value) {
  if (!value) return "—";
  if (Array.isArray(value)) {
    const [y, m, d] = value;
    return `${String(d).padStart(2, "0")}-${String(m).padStart(2, "0")}-${y}`;
  }
  return value;
}

/* =========================================================
   COMPONENT
========================================================= */

export default function QualityTestRegister() {
  const location = useLocation();
  // Role-based: Contractors get the "Update Test Result" submission form,
  // everyone else (Engineer, PMC, etc.) gets the review & approval modal.
  const isContractor = localStorage.getItem("userRoleNameFk") === "Contractor";
  const editModalView = isContractor ? "contractor" : "engineer";
  // "Create Test Obligation" is visible only to these roles (UI-only; not backend-enforced).
  const CAN_CREATE_OBLIGATION_ROLES = ["it admin", "data admin", "regular user"];
  const canCreateObligation = CAN_CREATE_OBLIGATION_ROLES.includes(
    (localStorage.getItem("userRoleNameFk") || "").trim().toLowerCase()
  );

  /* =======================================================
       DATA
    ======================================================= */

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [totalRecords, setTotalRecords] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [activeObligationId, setActiveObligationId] = useState(null);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [traceabilityObligationId, setTraceabilityObligationId] = useState(null);
  const [viewObligationId, setViewObligationId] = useState(null);
  const [openActionRow, setOpenActionRow] = useState(null);

  /* =======================================================
       FILTER OPTIONS (dropdown data — same real endpoints
       already used by Material Receipts)
    ======================================================= */

  const [projectOptions, setProjectOptions] = useState([]);
  const [sectionOptions, setSectionOptions] = useState([]);
  const [contractOptions, setContractOptions] = useState([]);
  const [materialOptions, setMaterialOptions] = useState([]);

  /* =======================================================
       FILTERS
    ======================================================= */

  const [projectFilter, setProjectFilter] = useState("");
  const [sectionFilter, setSectionFilter] = useState("");
  const [contractFilter, setContractFilter] = useState("");
  const [materialFilter, setMaterialFilter] = useState("");
  const [testStatusFilter, setTestStatusFilter] = useState("ALL");
  const [dateFilter, setDateFilter] = useState("");

  /* =======================================================
       SEARCH (debounced)
    ======================================================= */

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput);
      setCurrentPage(1);
    }, 400);
    return () => clearTimeout(timer);
  }, [searchInput]);

  /* =======================================================
       PAGINATION (server-driven — page is 0-indexed for the
       /api/quality/test-obligations endpoint)
    ======================================================= */

  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  const isMaterialReceiptForm = location.pathname.includes(
    "/materialreceiptsform"
  );

  /* =======================================================
       FETCH DROPDOWN OPTIONS — projects & materials once;
       sections & contracts re-fetch when project changes.
       Reuses the same real endpoints Material Receipts uses.
    ======================================================= */

  useEffect(() => {
    api
      .get(`${API_BASE_URL}/material-receipt/dropdown-projects`)
      .then((res) => {
        if (res.data.success) {
          setProjectOptions(res.data.data ?? []);
        }
      })
      .catch((err) => console.error("Error loading projects:", err));

    api
      .get(`${API_BASE_URL}/material-receipt/dropdown-materials`)
      .then((res) => {
        if (res.data.success) {
          setMaterialOptions(res.data.data ?? []);
        }
      })
      .catch((err) => console.error("Error loading materials:", err));
  }, []);

  useEffect(() => {
    if (!projectFilter) {
      setSectionOptions([]);
      setContractOptions([]);
      return;
    }

    api
      .get(`${API_BASE_URL}/material-receipt/dropdown-sections`, {
        params: { projectIdFk: projectFilter },
      })
      .then((res) => {
        if (res.data.success) {
          setSectionOptions(res.data.data ?? []);
        }
      })
      .catch((err) => console.error("Error loading sections:", err));

    api
      .get("/api/quality/test-obligations/contracts", { params: { projectId: projectFilter } })
      .then((res) => {
        setContractOptions(Array.isArray(res.data) ? res.data : []);
      })
      .catch((err) => console.error("Error loading contracts:", err));
  }, [projectFilter]);

  /* =======================================================
       FETCH REGISTER ROWS
    ======================================================= */

  const fetchRows = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await searchTestObligations({
        projectId: projectFilter || undefined,
        sectionId: sectionFilter || undefined,
        contractId: contractFilter || undefined,
        materialCode: materialFilter || undefined,
        testStatus: testStatusFilter === "ALL" ? undefined : testStatusFilter,
        q: search || undefined,
        dateFrom: dateFilter || undefined,
        page: currentPage - 1,
        size: itemsPerPage,
      });
      setRows(data?.data ?? []);
      setTotalPages(data?.totalPages ?? 0);
      setTotalRecords(data?.totalRecords ?? 0);
    } catch (err) {
      console.error("Failed to load test obligations:", err);
      setLoadError(
        err?.response?.data?.message || "Failed to load the Quality Test Register."
      );
      setRows([]);
      setTotalPages(0);
      setTotalRecords(0);
    } finally {
      setLoading(false);
    }
  }, [
    projectFilter,
    sectionFilter,
    contractFilter,
    materialFilter,
    testStatusFilter,
    search,
    dateFilter,
    currentPage,
    itemsPerPage,
  ]);

  useEffect(() => {
    if (!isMaterialReceiptForm) {
      fetchRows();
    }
  }, [isMaterialReceiptForm, fetchRows]);

  /* =======================================================
       FILTER CHANGE
    ======================================================= */

  const handleFilterChange = (setter) => (e) => {
    setter(e.target.value);
    setCurrentPage(1);
  };

  const handleProjectChange = (e) => {
    setProjectFilter(e.target.value);
    setSectionFilter("");
    setContractFilter("");
    setCurrentPage(1);
  };

  const handleClearFilters = () => {
    setProjectFilter("");
    setSectionFilter("");
    setContractFilter("");
    setMaterialFilter("");
    setTestStatusFilter("ALL");
    setDateFilter("");
    setSearchInput("");
    setSearch("");
    setCurrentPage(1);
  };

  /* =======================================================
       EDIT / CREATE
    ======================================================= */

  const handleEdit = (obligationId) => {
    setActiveObligationId(obligationId);
    setIsEditModalOpen(true);
  };

  const handleAdd = () => {
    setIsCreateModalOpen(true);
  };

  const startIndex = totalRecords === 0 ? 0 : (currentPage - 1) * itemsPerPage;

  return (
    <div className={styles.container}>
      <div className="pageHeading">
        <h2>Quality Test Register</h2>

        {canCreateObligation && (
          <div className={styles.actionButtons}>
            <button className="btn btn-primary" onClick={handleAdd}>
              <CirclePlus size={16} /> Create Test Obligation
            </button>
          </div>
        )}
      </div>

      {!isMaterialReceiptForm && (
        <div className="innerPage">
          {/* FILTER AREA */}

          <div className="filterRow">
            {/* PROJECT */}

            <div className="filterOptions">
              <label>Project</label>
              <select value={projectFilter} onChange={handleProjectChange}>
                <option value="">Select Project</option>
                {projectOptions.map((proj) => (
                  <option key={proj.projectIdFk ?? proj.id} value={proj.projectIdFk ?? proj.id}>
                    {proj.projectName ?? proj.name}
                  </option>
                ))}
              </select>
            </div>

            {/* SECTION */}

            <div className="filterOptions">
              <label>Section</label>
              <select
                value={sectionFilter}
                onChange={handleFilterChange(setSectionFilter)}
                disabled={!projectFilter}
              >
                <option value="">Select Section</option>
                {sectionOptions.map((sec) => (
                  <option key={sec.section_id ?? sec.id} value={sec.section_id ?? sec.id}>
                    {sec.section_name ?? sec.name}
                  </option>
                ))}
              </select>
            </div>

            {/* CONTRACT */}

            <div className="filterOptions">
              <label>Contract</label>
              <select
                value={contractFilter}
                onChange={handleFilterChange(setContractFilter)}
                disabled={!projectFilter}
              >
                <option value="">Select Contract</option>
                {contractOptions.map((con) => (
                  <option key={con.id} value={con.id}>
                    {con.name}
                  </option>
                ))}
              </select>
            </div>

            {/* MATERIAL */}

            <div className="filterOptions">
              <label>Material / Test Type</label>
              <select
                value={materialFilter}
                onChange={handleFilterChange(setMaterialFilter)}
              >
                <option value="">Select Material</option>
                {materialOptions.map((mat) => (
                  <option key={mat.materialCode} value={mat.materialCode}>
                    {mat.materialName}
                  </option>
                ))}
              </select>
            </div>

            {/* TEST STATUS */}

            <div className="filterOptions">
              <label>Test Status</label>
              <select
                value={testStatusFilter}
                onChange={handleFilterChange(setTestStatusFilter)}
              >
                {TEST_STATUS_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>

            {/* DATE */}

            <div className="filterOptions">
              <label>Date Range</label>
              <input
                type="date"
                value={dateFilter}
                onChange={(e) => {
                  setDateFilter(e.target.value);
                  setCurrentPage(1);
                }}
              />
            </div>

            {/* CLEAR */}

            <button
              type="button"
              className="btn btn-2 btn-primary"
              onClick={handleClearFilters}
            >
              <FaFilter />
              <span>Clear</span>
            </button>
          </div>

          {/* SHOW ENTRIES + SEARCH */}

          <div className="searchBar">
            {/* SHOW ENTRIES */}

            <div className="showEntriesCount">
              <label>Show</label>
              <select
                value={itemsPerPage}
                onChange={(e) => {
                  setItemsPerPage(Number(e.target.value));
                  setCurrentPage(1);
                }}
              >
                {[5, 10, 20, 50, 100].map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
              <span>entries</span>
            </div>

            {/* SEARCH */}

            <div className={styles.searchBox}>
              <input
                type="text"
                placeholder="Search..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    setSearch(searchInput);
                    setCurrentPage(1);
                  }
                }}
              />
              <button
                type="button"
                className="transparent-btn search-btn"
                onClick={() => {
                  setSearch(searchInput);
                  setCurrentPage(1);
                }}
              >
                <FaSearch />
              </button>
            </div>
          </div>

          {/* TABLE */}

          <div
            className="table-responsive"
            style={{ overflowX: "auto", maxWidth: "100%" }}
          >
            <table className={styles.projectTable}>
              <thead>
                <tr>
                  <th>Test Obligation Id</th>
                  <th>Project</th>
                  <th>Section</th>
                  <th>Contract</th>
                  <th>Material/Work</th>
                  <th>Test Name</th>
                  <th>Frequency Basis</th>
                  <th>Generated Form</th>
                  <th>Obligation Basis/Coverage</th>
                  <th>Triggers(Source)</th>
                  <th>Required By Date</th>
                  <th>Contract Status</th>
                  <th>Engineer Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="14" className={styles.noRecords}>
                      Loading...
                    </td>
                  </tr>
                ) : loadError ? (
                  <tr>
                    <td colSpan="14" className={styles.noRecords}>
                      {loadError}
                    </td>
                  </tr>
                ) : rows.length > 0 ? (
                  rows.map((row) => (
                    <tr key={row.id}>
                      <td>
                        <span className={styles.receiptId}>{row.obligationCode}</span>
                      </td>
                      <td>{row.projectName || "—"}</td>
                      <td>{row.sectionName || "—"}</td>
                      <td className={styles.contractCell}>{row.contractName || "—"}</td>
                      <td className={styles.materialCell}>{row.materialName || "—"}</td>
                      <td className={styles.batchLotNoCell}>{row.testName}</td>
                      <td className={styles.qtyReceivedCell}>{row.frequencyBasis || "—"}</td>
                      <td className={styles.unitCell}>
                        {row.generatedFrom?.replace(/_/g, " ")}
                      </td>
                      <td>{row.obligationBasisCoverage || "—"}</td>
                      <td>{row.batchLotNo || "—"}</td>
                      <td>{formatDate(row.requiredByDate)}</td>
                      <td>
                        <span
                          className={`${styles.statusBadge} ${
                            row.contractorStatus === "SUBMITTED"
                              ? styles.contractStatusSubmitted
                              : row.contractorStatus === "NOT_STARTED"
                              ? styles.contractStatusNotStarted
                              : row.contractorStatus === "PENDING"
                              ? styles.contractStatusPending
                              : styles.contractStatusNotStarted
                          }`}
                        >
                          {row.contractorStatus?.replace(/_/g, " ") || "—"}
                        </span>
                      </td>
                      <td>
                        <span
                          className={`${styles.statusBadge} ${
                            row.engineerStatus === "APPROVED"
                              ? styles.statusApproved
                              : row.engineerStatus === "PENDING"
                              ? styles.statusPending
                              : row.engineerStatus === "RETURNED"
                              ? styles.statusReturned
                              : row.engineerStatus === "NCR_RAISED"
                              ? styles.statusNCRRaised
                              : styles.statusNotStarted
                          }`}
                        >
                          {row.engineerStatus?.replace(/_/g, " ") || "—"}
                        </span>
                      </td>
                      <td className="action-cell" style={{ position: "relative", textAlign: "center" }}>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-primary"
                          title="View / Details"
                          onClick={() => {
                            setViewObligationId(row.id);
                            setIsViewModalOpen(true);
                          }}
                          style={{ marginRight: 4 }}
                        >
                          <FaEye />
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-primary"
                          title="More Actions"
                          onClick={() => setOpenActionRow(openActionRow === row.id ? null : row.id)}
                        >
                          ▾
                        </button>
                        {openActionRow === row.id && (
                          <div style={{
                            position: "absolute", right: 8, top: "100%", zIndex: 20,
                            background: "#fff", border: "1px solid #dde3ee", borderRadius: 6,
                            boxShadow: "0 6px 16px rgba(16,24,40,0.12)", minWidth: 160,
                            display: "flex", flexDirection: "column", overflow: "hidden",
                          }}>
                            {isContractor && row.contractorStatus !== "SUBMITTED" && (
                              <button
                                type="button"
                                style={{ background: "none", border: "none", textAlign: "left", padding: "10px 14px", cursor: "pointer" }}
                                onClick={() => {
                                  setOpenActionRow(null);
                                  handleEdit(row.id);
                                }}
                              >
                                View / Update
                              </button>
                            )}
                            {!isContractor && row.contractorStatus === "SUBMITTED" && (
                              <button
                                type="button"
                                style={{ background: "none", border: "none", textAlign: "left", padding: "10px 14px", cursor: "pointer" }}
                                onClick={() => {
                                  setOpenActionRow(null);
                                  handleEdit(row.id);
                                }}
                              >
                                Review
                              </button>
                            )}
                            <button
                              type="button"
                              style={{ background: "none", border: "none", textAlign: "left", padding: "10px 14px", cursor: "pointer", borderTop: "1px solid #edf0f6" }}
                              onClick={() => {
                                setOpenActionRow(null);
                                setViewObligationId(row.id);
                                setIsViewModalOpen(true);
                              }}
                            >
                              View Details
                            </button>
                            <button
                              type="button"
                              style={{ background: "none", border: "none", textAlign: "left", padding: "10px 14px", cursor: "pointer", borderTop: "1px solid #edf0f6" }}
                              onClick={() => {
                                setOpenActionRow(null);
                                setTraceabilityObligationId(row.id);
                              }}
                            >
                              View Traceability
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="14" className={styles.noRecords}>
                      No records found
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* PAGINATION */}

          <div className="paginationRow">
            <div className="entryCount">
              Showing {totalRecords === 0 ? 0 : startIndex + 1}
              {"–"}
              {Math.min(currentPage * itemsPerPage, totalRecords)} of {totalRecords} entries
            </div>
            <div className="pagination">
              <>
                <button
                  type="button"
                  disabled={currentPage === 1}
                  onClick={() => {
                    setCurrentPage((p) => Math.max(1, p - 1));
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  className="pageBtn"
                >
                  ‹
                </button>

                {Array.from({ length: totalPages }, (_, i) => i + 1)
                  .filter((pageNumber) => {
                    if (pageNumber <= 2 || pageNumber > totalPages - 2) {
                      return true;
                    }
                    if (
                      pageNumber >= currentPage - 1 &&
                      pageNumber <= currentPage + 1
                    ) {
                      return true;
                    }
                    return false;
                  })
                  .reduce((acc, pageNumber, index, arr) => {
                    if (index > 0 && pageNumber - arr[index - 1] > 1) {
                      acc.push("...");
                    }
                    acc.push(pageNumber);
                    return acc;
                  }, [])
                  .map((item, index) =>
                    item === "..." ? (
                      <span key={`ellipsis-${index}`} className={styles.ellipsis}>
                        ...
                      </span>
                    ) : (
                      <button
                        type="button"
                        key={item}
                        onClick={() => {
                          setCurrentPage(item);
                          window.scrollTo({ top: 0, behavior: "smooth" });
                        }}
                        className={`pageBtn ${item === currentPage ? styles.activePage : ""}`}
                      >
                        {item}
                      </button>
                    )
                  )}

                <button
                  type="button"
                  disabled={currentPage === totalPages || totalPages === 0}
                  onClick={() => {
                    setCurrentPage((p) => p + 1);
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  className="pageBtn"
                >
                  ›
                </button>
              </>
            </div>
          </div>
        </div>
      )}

      <Outlet onSaved={fetchRows} />

      <ToastContainer
        position="top-right"
        autoClose={4000}
        newestOnTop
        closeOnClick
        pauseOnHover
      />

      {isCreateModalOpen && (
        <CreateTestObligationModal
          createdBy={/* TODO: same unconfirmed current-user lookup gap as the Test Result modals */ localStorage.getItem("userId")}
          onClose={() => setIsCreateModalOpen(false)}
          onCreated={() => {
            setIsCreateModalOpen(false);
            fetchRows();
          }}
        />
      )}

      {isViewModalOpen && (
        <TestObligationDetailsModal
          obligationId={viewObligationId}
          onClose={() => {
            setIsViewModalOpen(false);
            setViewObligationId(null);
          }}
          onEdit={(id) => {
            setIsViewModalOpen(false);
            setViewObligationId(null);
            handleEdit(id);
          }}
        />
      )}

      {traceabilityObligationId && (
        <TraceabilityViewer
          obligationId={traceabilityObligationId}
          onClose={() => setTraceabilityObligationId(null)}
        />
      )}

      {isEditModalOpen && editModalView === "contractor" && (
        <ContractorEntryRouter
          obligationId={activeObligationId}
          onClose={() => {
            setIsEditModalOpen(false);
            setActiveObligationId(null);
            fetchRows();
          }}
          onSubmitted={() => {
            setIsEditModalOpen(false);
            setActiveObligationId(null);
            fetchRows();
          }}
        />
      )}

      {isEditModalOpen && editModalView === "engineer" && (
        <EngineerTestReviewModal
          obligationId={activeObligationId}
          onClose={() => {
            setIsEditModalOpen(false);
            setActiveObligationId(null);
          }}
          onReviewed={() => {
            setIsEditModalOpen(false);
            setActiveObligationId(null);
            fetchRows();
          }}
        />
      )}
    </div>
  );
}


/** Cube Compressive Strength records (1/7/28 day) get the stage-entry modal; every other test keeps the normal one. */
function ContractorEntryRouter({ obligationId, onClose, onSubmitted }) {
  const [hasStages, setHasStages] = useState(null);
  useEffect(() => {
    let active = true;
    getTestObligationDetail(obligationId)
      .then((d) => active && setHasStages((d.stages || []).length > 0))
      .catch(() => active && setHasStages(false));
    return () => {
      active = false;
    };
  }, [obligationId]);
  if (hasStages === null) return null;
  return hasStages ? (
    <CubeStagesModal obligationId={obligationId} onClose={onClose} onSubmitted={onSubmitted} />
  ) : (
    <ContractorTestResultModal obligationId={obligationId} onClose={onClose} onSubmitted={onSubmitted} />
  );
}