import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  FaPlusCircle,
  FaEdit,
  FaTimes,
  FaChevronLeft,
  FaChevronRight,
  FaSearch,
  FaFilter,
  FaCalendarAlt,
} from "react-icons/fa";

import { CirclePlus } from "lucide-react";
import { LuCloudDownload } from "react-icons/lu";
import { MdEditNote } from "react-icons/md";
import { format, isValid, startOfDay } from "date-fns";
import DatePicker from "react-datepicker";
import { useQueryClient } from "@tanstack/react-query";
import { toast, ToastContainer } from "react-toastify";
import "react-datepicker/dist/react-datepicker.css";
import "react-toastify/dist/ReactToastify.css";
import api from "../../../api/axiosInstance";
import { API_BASE_URL } from "../../../config";
import {
  fetchMaterialReceiptDetails,
  getMaterialReceiptDetailsErrorMessage,
  getMaterialReceiptDetailsErrorStatus,
  getMaterialReceiptDetailsQueryKey
} from "./materialReceiptDetails.query";

import styles from "./MaterialReceipts.module.css";

import { useNavigate, Outlet, useLocation } from "react-router-dom";

const MATERIAL_RECEIPT_STATUS = Object.freeze({
  DRAFT: {
    label: "Draft",
    className: styles.statusDraft
  },
  PENDING: {
    label: "Pending Review",
    className: styles.statusPending
  },
  PENDING_REVIEW: {
    label: "Pending Review",
    className: styles.statusPending
  },
  PARTIALLY_ACCEPTED: {
    label: "Partially Accepted",
    className: styles.statusPartiallyAccepted
  },
  ACCEPTED: {
    label: "Accepted",
    className: styles.statusAccepted
  },
  REJECTED: {
    label: "Rejected",
    className: styles.statusRejected
  }
});

function MaterialReceiptStatusBadge({ status }) {
  const rawStatus = String(status ?? "").trim();
  const normalizedStatus = rawStatus
    .toUpperCase()
    .replace(/\s+/g, "_");
  const presentation = MATERIAL_RECEIPT_STATUS[normalizedStatus];

  return (
    <span
      className={`${styles.statusBadge} ${presentation?.className ?? styles.statusUnknown
        }`}
    >
      {presentation?.label ?? (rawStatus || "Unknown")}
    </span>
  );
}

function TruncatedTableText({ value, className = "" }) {
  const displayValue = String(value ?? "").trim() || "—";

  return (
    <span
      className={`${styles.ellipsisText} ${className}`.trim()}
      title={displayValue}
    >
      {displayValue}
    </span>
  );
}


/* =========================================================
   HELPERS
========================================================= */

// Handles delivery_date coming back as [yyyy, m, d] (Jackson LocalDate
// bug — JavaTimeModule not registered) OR as a proper "yyyy-MM-dd" string
// once that's fixed on the backend.
function formatDate(value) {
  if (!value) return "";
  if (Array.isArray(value)) {
    const [y, m, d] = value;
    return `${String(d).padStart(2, "0")}-${String(m).padStart(2, "0")}-${y}`;
  }
  return value;
}

function formatDateForFilter(value) {
  if (!(value instanceof Date) || !isValid(value)) {
    return "";
  }

  return format(value, "yyyy-MM-dd");
}


/* =========================================================
   COMPONENT
========================================================= */

export default function MaterialReceipts() {

  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();

  /* =======================================================
     DATA
  ======================================================= */

  const [receipts, setReceipts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [openingReceiptId, setOpeningReceiptId] = useState(null);
  const [downloadingReceiptId, setDownloadingReceiptId] = useState(null);

  const [totalRecords, setTotalRecords] = useState(0);
  const [totalPages, setTotalPages] = useState(0);


  /* =======================================================
     FILTER OPTIONS (from /getMaterialReceiptFilterOptions)
  ======================================================= */

  const [filterOptions, setFilterOptions] = useState({
    projects: [],
    sections: [],
    contracts: [],
    materials: [],
  });


  /* =======================================================
     FILTERS
  ======================================================= */

  const [projectFilter, setProjectFilter] = useState("");
  const [sectionFilter, setSectionFilter] = useState("");
  const [contractFilter, setContractFilter] = useState("");
  const [materialFilter, setMaterialFilter] = useState("");
  const [draftDateRange, setDraftDateRange] = useState([null, null]);
  const [appliedDateRange, setAppliedDateRange] = useState({
    from: "",
    to: "",
  });
  const [draftStartDate, draftEndDate] = draftDateRange;

  const latestSelectableDate = startOfDay(new Date());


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
     PAGINATION (server-driven)
  ======================================================= */

  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);


  /* =======================================================
     ROUTE STATE
  ======================================================= */

  const isMaterialReceiptForm =
    location.pathname.includes("/materialreceiptsform");


  /* =======================================================
     FETCH FILTER OPTIONS
  ======================================================= */

  const fetchFilterOptions = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (projectFilter) params.append("project_id", projectFilter);
      if (sectionFilter) params.append("section_id", sectionFilter);
      if (contractFilter) params.append("contract_id", contractFilter);
      if (materialFilter) params.append("material_name", materialFilter);

      const response = await api.get(
        `${API_BASE_URL}/material-receipt/ajax/getMaterialReceiptFilterOptions?${params.toString()}`
      );
      console.log(response.data, "********OPtions*********");
      setFilterOptions({
        projects: response.data?.projects ?? [],
        sections: response.data?.sections ?? [],
        contracts: response.data?.contracts ?? [],
        materials: response.data?.materials ?? [],
      });

    } catch (err) {
      console.error("Failed to load filter options:", err);
    }
  }, [projectFilter, sectionFilter, contractFilter, materialFilter]);


  /* =======================================================
     FETCH RECEIPTS
  ======================================================= */

  const fetchReceipts = useCallback(async () => {

    setLoading(true);
    setLoadError(null);

    try {

      const params = new URLSearchParams();
      params.append("page", currentPage);
      params.append("pageSize", itemsPerPage);

      if (projectFilter) params.append("project_id", projectFilter);
      if (sectionFilter) params.append("section_id", sectionFilter);
      if (contractFilter) params.append("contract_id", contractFilter);
      if (materialFilter) params.append("material_name", materialFilter);
      if (appliedDateRange.from) {
        params.append("delivery_date_from", appliedDateRange.from);
      }
      if (appliedDateRange.to) {
        params.append("delivery_date_to", appliedDateRange.to);
      }
      if (search) params.append("search", search);

      const response = await api.get(
        `${API_BASE_URL}/material-receipt/ajax/getMaterialReceipts?${params.toString()}`
      );

      const payload = response.data || {};

      setReceipts(payload.data ?? []);
      setTotalRecords(payload.totalRecords ?? 0);
      setTotalPages(payload.totalPages ?? 0);

    } catch (err) {

      console.error("Failed to load material receipts:", err);
      setLoadError(
        err?.response?.data?.message ||
        "Failed to load material receipts."
      );
      setReceipts([]);
      setTotalRecords(0);
      setTotalPages(0);

    } finally {

      setLoading(false);

    }

  }, [
    currentPage,
    itemsPerPage,
    projectFilter,
    sectionFilter,
    contractFilter,
    materialFilter,
    appliedDateRange.from,
    appliedDateRange.to,
    search,
  ]);


  // Fetch list on mount, and whenever filters/page/search change,
  // and whenever we return from the add/edit form
  useEffect(() => {
    if (!isMaterialReceiptForm) {
      fetchReceipts();
    }
  }, [isMaterialReceiptForm, fetchReceipts]);

  // Fetch dropdown options on mount, and re-narrow whenever any filter changes
  useEffect(() => {
    if (!isMaterialReceiptForm) {
      fetchFilterOptions();
    }
  }, [isMaterialReceiptForm, fetchFilterOptions]);


  /* =======================================================
     FILTER CHANGE
  ======================================================= */

  const handleFilterChange = (setter) => (e) => {
    setter(e.target.value);
    setCurrentPage(1);
  };

  const handleDateRangeChange = (dates) => {
    const normalizedDates = Array.isArray(dates)
      ? dates
      : [null, null];
    const [startDate, endDate] = normalizedDates;

    setDraftDateRange([startDate, endDate]);

    if (!startDate && !endDate) {
      setAppliedDateRange({ from: "", to: "" });
      setCurrentPage(1);
      return;
    }

    if (startDate && endDate) {
      setAppliedDateRange({
        from: formatDateForFilter(startDate),
        to: formatDateForFilter(endDate),
      });
      setCurrentPage(1);
    }
  };


  /* =======================================================
     CLEAR FILTER
  ======================================================= */

  const handleClearFilters = () => {

    setProjectFilter("");
    setSectionFilter("");
    setContractFilter("");
    setMaterialFilter("");
    setDraftDateRange([null, null]);
    setAppliedDateRange({ from: "", to: "" });
    setSearchInput("");
    setSearch("");

    setCurrentPage(1);
  };


  /* =======================================================
     ADD / EDIT — routed to MaterialReceiptsForm
  ======================================================= */

  const handleAdd = () => {
    navigate("materialreceiptsform");
  };

  const handleEdit = async (receipt) => {
    const receiptId = receipt?.receipt_id;

    if (!receiptId || openingReceiptId) {
      return;
    }

    setOpeningReceiptId(receiptId);

    try {
      await queryClient.fetchQuery({
        queryKey: getMaterialReceiptDetailsQueryKey(receiptId),
        queryFn: ({ signal }) =>
          fetchMaterialReceiptDetails(receiptId, signal),
        staleTime: 0,
        retry: false
      });

      navigate(`materialreceiptsform/${encodeURIComponent(receiptId)}`);
    } catch (error) {
      if (getMaterialReceiptDetailsErrorStatus(error) !== 401) {
        toast.error(getMaterialReceiptDetailsErrorMessage(error));
      }
    } finally {
      setOpeningReceiptId(null);
    }
  };


  /* =======================================================
     DOWNLOAD — receipt details + all attachments, as one PDF
  ======================================================= */

  const handleDownloadReceipt = async (receipt) => {
    const receiptId = receipt?.receipt_id;

    if (!receiptId || downloadingReceiptId || openingReceiptId) {
      return;
    }

    setDownloadingReceiptId(receiptId);
    const toastId = toast.loading(`Preparing PDF for ${receiptId}...`);

    try {
      // Same details call the Edit screen uses: receipt + items + documents.
      const details = await queryClient.fetchQuery({
        queryKey: getMaterialReceiptDetailsQueryKey(receiptId),
        queryFn: ({ signal }) =>
          fetchMaterialReceiptDetails(receiptId, signal),
        staleTime: 0,
        retry: false
      });

      // Loaded on demand so pdf-lib doesn't bloat the main bundle.
      const { buildMaterialReceiptPdf } = await import("./materialReceiptPdf");

      const pdfBytes = await buildMaterialReceiptPdf({
        receipt: details,
        fetchDocument: async (doc) => {
          if (!doc?.downloadUrl) {
            throw new Error("No download URL");
          }
          const url = /^https?:\/\//i.test(doc.downloadUrl)
            ? doc.downloadUrl
            : `${API_BASE_URL.replace(/\/+$/, "")}/${doc.downloadUrl.replace(/^\/+/, "")}`;
          const response = await api.get(url, { responseType: "arraybuffer" });
          return response.data;
        },
        onProgress: (done, total) =>
          toast.update(toastId, {
            render: `Preparing PDF for ${receiptId} (attachment ${done}/${total})...`
          })
      });

      const blobUrl = window.URL.createObjectURL(
        new Blob([pdfBytes], { type: "application/pdf" })
      );
      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = `Material_Receipt_${String(receiptId).replace(/[^\w.-]+/g, "_")}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(blobUrl);

      toast.update(toastId, {
        render: "Material receipt PDF downloaded.",
        type: "success",
        isLoading: false,
        autoClose: 3000
      });
    } catch (error) {
      toast.update(toastId, {
        render:
          getMaterialReceiptDetailsErrorStatus(error) === 401
            ? "Session expired. Please log in again."
            : error?.response?.data?.message ||
            error?.message ||
            "Failed to download the material receipt PDF.",
        type: "error",
        isLoading: false,
        autoClose: 5000
      });
    } finally {
      setDownloadingReceiptId(null);
    }
  };


  /* =======================================================
     PAGE CHANGE
  ======================================================= */

  const goToPage = (page) => {

    if (
      page < 1 ||
      page > totalPages
    ) {
      return;
    }

    setCurrentPage(page);
  };


  const startIndex = totalRecords === 0 ? 0 : (currentPage - 1) * itemsPerPage + 1;
  const endIndex = Math.min(currentPage * itemsPerPage, totalRecords);


  return (
    <div className={styles.container}>

      {!isMaterialReceiptForm && (
        <div className={`pageHeading ${styles.materialReceiptsHeading}`}>

          <h2>Material Receipts</h2>

          {(localStorage.getItem("userRoleNameFk") === "Contractor" ||
            localStorage.getItem("userRoleNameFk") === "IT Admin") && (

              <div style={{ display: "flex", gap: 10 }}>
                <button className="btn btn-primary" onClick={handleAdd}>
                  <CirclePlus size={16} /> Add
                </button>
              </div>
            )}
        </div>

      )}

      {!isMaterialReceiptForm && (

        <div className="innerPage">


          {/* FILTER AREA */}

          <div className="filterRow">


            {/* PROJECT */}

            <div className="filterOptions">

              <label>Select Project</label>
              <select
                value={projectFilter}
                onChange={handleFilterChange(setProjectFilter)}
              >
                <option value="">
                  Select Project
                </option>

                {filterOptions.projects.filter(elm => elm.name).map((proj) => (
                  <option key={proj.id} value={proj.id}>
                    {proj.name}
                  </option>
                ))}

              </select>

            </div>


            {/* SECTION */}

            <div className="filterOptions">
              <label>Select Section</label>
              <select
                value={sectionFilter}
                onChange={handleFilterChange(setSectionFilter)}
              >

                <option value="">
                  Select Section
                </option>

                {filterOptions.sections.filter(elm => elm.name).map((sec) => (
                  <option key={sec.id} value={sec.id}>
                    {sec.name}
                  </option>
                ))}

              </select>

            </div>


            {/* CONTRACT */}

            <div className="filterOptions">

              <label>Select Contract</label>
              <select
                value={contractFilter}
                onChange={handleFilterChange(setContractFilter)}
              >

                <option value="">
                  Select Contract
                </option>

                {filterOptions.contracts.filter(elm => elm.name).map((con) => (
                  <option key={con.id} value={con.id}>
                    {con.name}
                  </option>
                ))}

              </select>

            </div>


            {/* MATERIAL */}

            <div className="filterOptions">

              <label> Select Material</label>

              <select
                value={materialFilter}
                onChange={handleFilterChange(setMaterialFilter)}
              >

                <option value="">
                  Select Material
                </option>

                {filterOptions.materials.filter(elm => elm.name).map((mat) => (
                  <option key={mat.id} value={mat.name}>
                    {mat.name}
                  </option>
                ))}

              </select>

            </div>


            {/* DATE RANGE */}

            <div className={`filterOptions ${styles.dateRangeFilter}`}>
              <label htmlFor="material-receipt-date-range">
                Select Date Range
              </label>
              <DatePicker
                id="material-receipt-date-range"
                selected={draftStartDate}
                startDate={draftStartDate}
                endDate={draftEndDate}
                onChange={handleDateRangeChange}
                selectsRange
                allowSameDay
                swapRange
                maxDate={latestSelectableDate}
                dateFormat="dd-MM-yyyy"
                rangeSeparator=" – "
                placeholderText="dd-mm-yyyy – dd-mm-yyyy"
                isClearable
                clearButtonTitle="Clear delivery date range"
                aria-describedby="material-receipt-date-range-help"
                wrapperClassName={styles.datePickerWrapper}
                className={styles.dateRangeInput}
                popperClassName={styles.datePickerPopper}
                clearButtonClassName={styles.datePickerClearButton}
                autoComplete="off"
              />
              <span
                id="material-receipt-date-range-help"
                className={styles.visuallyHidden}
              >
                Select a start and end date. The filter applies after both
                dates are selected.
              </span>
              {draftStartDate && !draftEndDate && (
                <span className={styles.dateRangeHint} aria-live="polite">
                  Select an end date to apply the filter.
                </span>
              )}
            </div>


            {/* CLEAR */}

            <button
              type="button"
              className="btn btn-2 btn-primary"
              onClick={handleClearFilters}
            >
              <FaFilter />

              <span>
                Clear
              </span>

            </button>

          </div>


          {/* SHOW ENTRIES + SEARCH */}

          <div className="searchBar">

            {/* SHOW ENTRIES */}

            <div className="showEntriesCount">

              <label>
                Show
              </label>

              <select
                value={itemsPerPage}
                onChange={(e) => {

                  const newPerPage =
                    Number(e.target.value);

                  setItemsPerPage(newPerPage);

                  setCurrentPage(1);

                }}
              >

                {[5, 10, 20, 50, 100].map(
                  (size) => (

                    <option
                      key={size}
                      value={size}
                    >
                      {size}
                    </option>

                  )
                )}

              </select>

              <span>
                entries
              </span>

            </div>


            {/* SEARCH */}

            <div className={styles.searchBox}>

              <input
                type="text"
                placeholder="Search..."
                value={searchInput}
                onChange={(e) => {
                  setSearchInput(e.target.value);
                }}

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
          >          <table className={styles.projectTable}>
              <thead>
                <tr>
                  <th>Receipt ID</th>
                  <th>Project</th>
                  <th>Section</th>
                  <th>Contract</th>
                  <th>Material</th>
                  <th>Batch / Lot No.</th>
                  <th>Qty Received</th>
                  <th>Unit</th>
                  <th>Date of Delivery</th>
                  <th>Invoice No.</th>
                  <th>Status</th>
                  <th>Created On</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="13" className={styles.noRecords}>
                      Loading...
                    </td>
                  </tr>
                ) : loadError ? (
                  <tr>
                    <td colSpan="13" className={styles.noRecords}>
                      {loadError}
                    </td>
                  </tr>
                ) : receipts.length > 0 ? (
                  receipts.map((receipt) => (
                    <tr key={`${receipt.receipt_id}-${receipt.material_name}-${receipt.unit}`}>
                      <td>
                        <TruncatedTableText
                          value={receipt.receipt_id}
                          className={styles.receiptId}
                        />
                      </td>
                      <td>
                        <TruncatedTableText
                          value={[receipt.project_id, receipt.project_name]
                            .filter(Boolean)
                            .join(" - ")}
                          className={styles.projectCell}
                        />
                      </td>
                      <td>
                        <TruncatedTableText
                          value={receipt.section_name}
                          className={styles.sectionCell}
                        />
                      </td>
                      <td>
                        <TruncatedTableText
                          value={receipt.contract_short_name}
                          className={styles.contractCell}
                        />
                      </td>
                      <td>
                        <TruncatedTableText
                          value={receipt.material_name}
                          className={styles.materialCell}
                        />
                      </td>
                      <td>
                        <TruncatedTableText
                          value={receipt.batch_lot_no}
                          className={styles.batchLotNoCell}
                        />
                      </td>
                      <td className={styles.qtyReceivedCell}>{receipt.quantity}</td>
                      <td className={styles.unitCell}>{receipt.unit}</td>
                      <td>{formatDate(receipt.delivery_date)}</td>
                      <td>
                        <TruncatedTableText
                          value={receipt.invoice_no}
                          className={styles.invoiceCell}
                        />
                      </td>
                      <td>
                        <MaterialReceiptStatusBadge status={receipt.status} />
                      </td>
                      <td>{receipt.created_on}</td>
                      <td className={styles.actionCell}>
                        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                          <button
                            type="button"
                            className={styles.receiptActionButton}
                            title={
                              downloadingReceiptId === receipt.receipt_id
                                ? "Preparing PDF..."
                                : "Download receipt with attachments (PDF)"
                            }
                            aria-label={`Download material receipt ${receipt.receipt_id} as PDF`}
                            onClick={() => handleDownloadReceipt(receipt)}
                            disabled={
                              downloadingReceiptId !== null ||
                              openingReceiptId !== null
                            }
                          >
                            {downloadingReceiptId === receipt.receipt_id ? (
                              <span
                                className={styles.actionSpinner}
                                aria-hidden="true"
                              />
                            ) : (
                              <LuCloudDownload
                                className={styles.editActionIcon}
                                aria-hidden="true"
                              />
                            )}
                          </button>
                          <button
                            type="button"
                            className={styles.receiptActionButton}
                            title={
                              openingReceiptId === receipt.receipt_id
                                ? "Opening receipt"
                                : "Edit"
                            }
                            aria-label={
                              openingReceiptId === receipt.receipt_id
                                ? "Opening material receipt"
                                : `Edit material receipt ${receipt.receipt_id}`
                            }
                            onClick={() => handleEdit(receipt)}
                            disabled={
                              openingReceiptId !== null ||
                              downloadingReceiptId !== null
                            }
                          >
                            {openingReceiptId === receipt.receipt_id ? (
                              <span
                                className={styles.actionSpinner}
                                aria-hidden="true"
                              />
                            ) : (
                              <FaEdit
                                className={styles.editActionIcon}
                                aria-hidden="true"
                              />
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="13" className={styles.noRecords}>
                      No records found
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* PAGINATION */}

          <div className="paginationRow">
            {/* RECORD COUNT */}
            <div className="entryCount">
              Showing{" "}
              {startIndex}
              {"–"}
              {endIndex}
              {" "}of{" "}
              {totalRecords}
              {" "}entries
            </div>
            {/* PAGINATION */}
            <div className="pagination">
              <>
                {/* PREVIOUS */}
                <button
                  type="button"
                  disabled={currentPage === 1}
                  onClick={() => {
                    goToPage(currentPage - 1);
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  className="pageBtn"
                >
                  ‹
                </button>
                {/* PAGE NUMBERS */}
                {Array.from(
                  { length: totalPages },
                  (_, i) => i + 1
                )
                  .filter((pageNumber) => {

                    if (
                      pageNumber <= 2 ||
                      pageNumber > totalPages - 2
                    ) {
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

                  .reduce(
                    (acc, pageNumber, index, arr) => {

                      if (
                        index > 0 &&
                        pageNumber - arr[index - 1] > 1
                      ) {
                        acc.push("...");
                      }

                      acc.push(pageNumber);

                      return acc;

                    },
                    []
                  )

                  .map((item, index) => (

                    item === "..." ? (

                      <span
                        key={`ellipsis-${index}`}
                        className={styles.ellipsis}
                      >
                        ...
                      </span>

                    ) : (

                      <button
                        type="button"
                        key={item}
                        onClick={() => {
                          goToPage(item);
                          window.scrollTo({ top: 0, behavior: "smooth" });
                        }}
                        className={`pageBtn ${item === currentPage ? styles.activePage : ""
                          }`}
                      >
                        {item}
                      </button>

                    )

                  ))}


                {/* NEXT */}

                <button
                  type="button"
                  disabled={currentPage === totalPages || totalPages === 0}
                  onClick={() => {
                    goToPage(currentPage + 1);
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
      <Outlet context={{ onSaved: fetchReceipts }} />
      <ToastContainer
        position="top-right"
        autoClose={4000}
        newestOnTop
        closeOnClick
        pauseOnHover
      />
    </div>
  );
}