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
import api from "../../../api/axiosInstance";
import { API_BASE_URL } from "../../../config";

import styles from "./MaterialReceipts.module.css";

import { useNavigate, Outlet, useLocation } from "react-router-dom";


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


/* =========================================================
   COMPONENT
========================================================= */

export default function MaterialReceipts() {

  const navigate = useNavigate();
  const location = useLocation();

  /* =======================================================
     DATA
  ======================================================= */

  const [receipts, setReceipts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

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
  const [dateFromFilter, setDateFromFilter] = useState("");
  const [dateToFilter, setDateToFilter] = useState("");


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
      if (dateFromFilter) params.append("delivery_date_from", dateFromFilter);
      if (dateToFilter) params.append("delivery_date_to", dateToFilter);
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
    dateFromFilter,
    dateToFilter,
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


  /* =======================================================
     CLEAR FILTER
  ======================================================= */

  const handleClearFilters = () => {

    setProjectFilter("");
    setSectionFilter("");
    setContractFilter("");
    setMaterialFilter("");
    setDateFromFilter("");
    setDateToFilter("");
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

  const handleEdit = (receipt) => {
    navigate(
      `materialreceiptsform/${encodeURIComponent(receipt.receipt_id)}`,
      {
        state: {
          receipt,
          receiptItems: receipts.filter(
            (item) => item.receipt_id === receipt.receipt_id
          ),
        },
      }
    );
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


  /* =======================================================
     STATUS CLASS
  ======================================================= */

  const getStatusClass = (status) => {

    switch (status) {

      case "SUBMITTED":
      case "Accepted":
        return styles.statusAccepted;

      case "REJECTED":
      case "Rejected":
        return styles.statusRejected;

      case "DRAFT":
      case "Pending Review":
      default:
        return styles.statusPending;

    }

  };


  const startIndex = totalRecords === 0 ? 0 : (currentPage - 1) * itemsPerPage + 1;
  const endIndex = Math.min(currentPage * itemsPerPage, totalRecords);


  return (
    <div className={styles.container}>

      { !isMaterialReceiptForm &&(
        <div className="pageHeading">

          <h2>
            Material Receipts
          </h2>

          <div style={{ display: "flex", gap: 10 }}>

            <button className="btn btn-primary" onClick={handleAdd}>
              <CirclePlus size={16} /> Add
            </button>

          </div>

        </div>

      )}

      { !isMaterialReceiptForm &&(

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

                {filterOptions.projects.map((proj) => (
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

                {filterOptions.sections.map((sec) => (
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

                {filterOptions.contracts.map((con) => (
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

                {filterOptions.materials.map((mat) => (
                  <option key={mat.id} value={mat.name}>
                    {mat.name}
                  </option>
                ))}

              </select>

            </div>


            {/* DATE RANGE */}

            <div className="filterOptions">
              <label>From Date</label>
              <input
                type="date"
                value={dateFromFilter}
                onChange={(e) => {
                  setDateFromFilter(e.target.value);
                  setCurrentPage(1);
                }}
              />
            </div>

            <div className="filterOptions">
              <label>To Date</label>
              <input
                type="date"
                value={dateToFilter}
                min={dateFromFilter || undefined}
                onChange={(e) => {
                  setDateToFilter(e.target.value);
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
                    <tr key={receipt.receipt_id}>
                      <td>
                        <span className={styles.receiptId}>
                          {receipt.receipt_id}
                        </span>
                      </td>
                      <td>{receipt.project_id} - {receipt.project_name}</td>
                      <td>{receipt.section_name}</td>
                      <td className={styles.contractCell}>{receipt.contract_short_name}</td>
                      <td className={styles.materialCell}>{receipt.material_name}</td>
                      <td className={styles.batchLotNoCell}>{receipt.batch_lot_no}</td>
                      <td className={styles.qtyReceivedCell}>{receipt.quantity}</td>
                      <td className={styles.unitCell}>{receipt.unit}</td>
                      <td>{formatDate(receipt.delivery_date)}</td>
                      <td>{receipt.invoice_no}</td>
                      <td>
                        <span
                          className={`${styles.statusBadge} ${getStatusClass(receipt.status)}`}
                        >
                          {receipt.status}
                        </span>
                      </td>
                      <td>{receipt.created_on}</td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-primary"
                          title="Edit"
                          onClick={() => handleEdit(receipt)}
                        >
                          <FaEdit />
                        </button>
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
                          className={`pageBtn ${
                            item === currentPage ? styles.activePage : ""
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
    </div>
  );
}