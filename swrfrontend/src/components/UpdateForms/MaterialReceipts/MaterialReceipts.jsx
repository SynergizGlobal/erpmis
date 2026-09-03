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


  /* =======================================================
     FILTERS
  ======================================================= */

  const [projectFilter, setProjectFilter] = useState("");
  const [sectionFilter, setSectionFilter] = useState("");
  const [contractFilter, setContractFilter] = useState("");
  const [materialFilter, setMaterialFilter] = useState("");
  const [dateFilter, setDateFilter] = useState("");


  /* =======================================================
     SEARCH
  ======================================================= */

  const [search, setSearch] = useState("");


  /* =======================================================
     PAGINATION
  ======================================================= */

  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);


  /* =======================================================
     ROUTE STATE
  ======================================================= */

  const isMaterialReceiptForm =
    location.pathname.includes("/materialreceiptsform");


  /* =======================================================
     FETCH RECEIPTS
  ======================================================= */

  const fetchReceipts = useCallback(async () => {

    setLoading(true);
    setLoadError(null);

    try {

      const response = await api.get(`${API_BASE_URL}/material-receipt/ajax/getMaterialReceipts`);

      // Handles either a raw array, or a { success, data } envelope
      const data = Array.isArray(response.data)
        ? response.data
        : response.data?.data ?? [];

      setReceipts(data);

    } catch (err) {

      console.error("Failed to load material receipts:", err);
      setLoadError(
        err?.response?.data?.message ||
        "Failed to load material receipts."
      );

    } finally {

      setLoading(false);

    }

  }, []);


  // Fetch on mount, and re-fetch whenever we return from the add/edit form
  useEffect(() => {

    if (!isMaterialReceiptForm) {
      fetchReceipts();
    }

  }, [isMaterialReceiptForm, fetchReceipts]);


  /* =======================================================
     DROPDOWN VALUES
  ======================================================= */

  const projectOptions = useMemo(() => {
    return [...new Set(receipts.map((item) => item.project))];
  }, [receipts]);


  const sectionOptions = useMemo(() => {
    return [...new Set(receipts.map((item) => item.section))];
  }, [receipts]);


  const contractOptions = useMemo(() => {
    return [...new Set(receipts.map((item) => item.contract))];
  }, [receipts]);


  const materialOptions = useMemo(() => {
    return [...new Set(receipts.map((item) => item.material))];
  }, [receipts]);


  /* =======================================================
     FILTER + SEARCH
  ======================================================= */

  const filteredReceipts = useMemo(() => {

    const searchText = search.toLowerCase().trim();

    return receipts.filter((item) => {

      const matchesProject =
        !projectFilter ||
        item.project === projectFilter;

      const matchesSection =
        !sectionFilter ||
        item.section === sectionFilter;

      const matchesContract =
        !contractFilter ||
        item.contract === contractFilter;

      const matchesMaterial =
        !materialFilter ||
        item.material === materialFilter;

      const matchesDate =
        !dateFilter ||
        item.dateOfDelivery === dateFilter;

      const matchesSearch =
        !searchText ||
        Object.values(item)
          .join(" ")
          .toLowerCase()
          .includes(searchText);

      return (
        matchesProject &&
        matchesSection &&
        matchesContract &&
        matchesMaterial &&
        matchesDate &&
        matchesSearch
      );

    });

  }, [
    receipts,
    projectFilter,
    sectionFilter,
    contractFilter,
    materialFilter,
    dateFilter,
    search,
  ]);


  /* =======================================================
     PAGINATION
  ======================================================= */

  const totalPages = Math.ceil(
    filteredReceipts.length / itemsPerPage
  );

  const safeCurrentPage =
    currentPage > totalPages && totalPages > 0
      ? totalPages
      : currentPage;

  const startIndex =
    (safeCurrentPage - 1) * itemsPerPage;

  const paginatedReceipts =
    filteredReceipts.slice(
      startIndex,
      startIndex + itemsPerPage
    );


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
    setDateFilter("");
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
      `materialreceiptsform/${encodeURIComponent(receipt.receiptId)}`,
      {
        state: {
          receipt,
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

      case "Accepted":
        return styles.statusAccepted;

      case "Rejected":
        return styles.statusRejected;

      case "Pending Review":
      default:
        return styles.statusPending;

    }

  };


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
                onChange={handleFilterChange(
                  setProjectFilter
                )}
              >
                <option value="">
                  Select Project
                </option>

                {projectOptions.map(
                  (project) => (
                    <option
                      key={project}
                      value={project}
                    >
                      {project}
                    </option>
                  )
                )}

              </select>

            </div>


            {/* SECTION */}

            <div className="filterOptions">
              <label>Select Section</label>
              <select
                value={sectionFilter}
                onChange={handleFilterChange(
                  setSectionFilter
                )}
              >

                <option value="">
                  Select Section
                </option>

                {sectionOptions.map(
                  (section) => (
                    <option
                      key={section}
                      value={section}
                    >
                      {section}
                    </option>
                  )
                )}

              </select>

            </div>


            {/* CONTRACT */}

            <div className="filterOptions">

              <label>Select Contract</label>
              <select
                value={contractFilter}
                onChange={handleFilterChange(
                  setContractFilter
                )}
              >

                <option value="">
                  Select Contract
                </option>

                {contractOptions.map(
                  (contract) => (
                    <option
                      key={contract}
                      value={contract}
                    >
                      {contract}
                    </option>
                  )
                )}

              </select>

            </div>


            {/* MATERIAL */}

            <div className="filterOptions">

              <label> Select Material</label>

              <select
                value={materialFilter}
                onChange={handleFilterChange(
                  setMaterialFilter
                )}
              >

                <option value="">
                  Select Material
                </option>

                {materialOptions.map(
                  (material) => (
                    <option
                      key={material}
                      value={material}
                    >
                      {material}
                    </option>
                  )
                )}

              </select>

            </div>


            {/* DATE */}

            <div className="filterOptions">

              <label>Select Date Range</label>
                <input
                  type="date"
                  value={
                    dateFilter
                      ? (() => {
                          const [
                            day,
                            month,
                            year,
                          ] =
                            dateFilter.split("/");

                          return `${year}-${month}-${day}`;
                        })()
                      : ""
                  }
                  onChange={(e) => {

                    const value =
                      e.target.value;

                    if (!value) {

                      setDateFilter("");

                      setCurrentPage(1);

                      return;
                    }

                    const [
                      year,
                      month,
                      day,
                    ] = value.split("-");

                    setDateFilter(
                      `${day}/${month}/${year}`
                    );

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
                value={search}
                onChange={(e) => {

                  setSearch(
                    e.target.value
                  );

                  setCurrentPage(1);

                }}

                onKeyDown={(e) => {

                  if (e.key === "Enter") {

                    setCurrentPage(1);

                  }

                }}
              />

              <button
                type="button"
                className="transparent-btn search-btn"
                onClick={() => {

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
                    <td
                      colSpan="13"
                      className={styles.noRecords}
                    >
                      Loading...
                    </td>
                  </tr>
                ) : loadError ? (
                  <tr>
                    <td
                      colSpan="13"
                      className={styles.noRecords}
                    >
                      {loadError}
                    </td>
                  </tr>
                ) : paginatedReceipts.length > 0 ? (
                  paginatedReceipts.map(
                    (receipt) => {
						console.log("recept..", receipt)
						return(
						
                      <tr
                        key={
                          receipt.receipt_id
                        }
                      >
                        <td>
                          <span className={styles.receiptId}>
                            {
                              receipt.receipt_id
                            }
                          </span>
                        </td>
						<td>{receipt.project_id} - {receipt.project_name}</td>
                        <td>{receipt.section_name}</td>
                        <td className={styles.contractCell}>{receipt.contract_short_name}</td>
                        <td className={styles.materialCell}>{receipt.material_name}</td>
                        <td className={styles.batchLotNoCell}>{receipt.batch_lot_no}</td>
                        <td className={styles.qtyReceivedCell}>{receipt.quantity}</td>
                        <td className={styles.unitCell}>{receipt.unit}</td>
                        <td>{receipt.delivery_date}</td>
                        <td>{receipt.invoice_no}</td>
                        <td>
                          <span
                            className={`${styles.statusBadge} ${getStatusClass(
                              receipt.status
                            )}`}
                          >
                            {
                              receipt.status
                            }
                          </span>
                        </td>
                        <td>{receipt.created_on}</td>
                        <td>
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-primary"
                            title="Edit"
                            onClick={() =>
                              handleEdit(
                                receipt
                              )
                            }
                          >
                            <FaEdit />
                          </button>
                        </td>
                      </tr>
                    )}
					
                  )
                ) : (
                  <tr>
                    <td
                      colSpan="13"
                      className={styles.noRecords}
                    >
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
              {filteredReceipts.length === 0
                ? 0
                : startIndex + 1}
              {"–"}
              {Math.min(
                safeCurrentPage * itemsPerPage,
                filteredReceipts.length
              )}
              {" "}of{" "}
              {filteredReceipts.length}
              {" "}entries
            </div>
            {/* PAGINATION */}
            <div className="pagination">
                <>
                  {/* PREVIOUS */}
                  <button
                    type="button"
                    disabled={
                      safeCurrentPage === 1
                    }
                    onClick={() => {
                      setCurrentPage(
                        safeCurrentPage - 1
                      );
                      window.scrollTo({
                        top: 0,
                        behavior: "smooth"
                      });
                    }}
                    className="pageBtn"
                  >
                    ‹
                  </button>
                  {/* PAGE NUMBERS */}
                  {Array.from(
                    {
                      length: totalPages
                    },
                    (_, i) => i + 1
                  )
                    .filter((pageNumber) => {

                      /*
                      * Always show:
                      * first 2 pages
                      * last 2 pages
                      * current page +/- 1
                      */

                      if (
                        pageNumber <= 2 ||
                        pageNumber > totalPages - 2
                      ) {
                        return true;
                      }

                      if (
                        pageNumber >= safeCurrentPage - 1 &&
                        pageNumber <= safeCurrentPage + 1
                      ) {
                        return true;
                      }

                      return false;

                    })

                    .reduce(
                      (acc, pageNumber, index, arr) => {

                        if (
                          index > 0 &&
                          pageNumber -
                            arr[index - 1] >
                            1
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
                          className={
                            styles.ellipsis
                          }
                        >
                          ...
                        </span>

                      ) : (

                        <button
                          type="button"
                          key={item}
                          onClick={() => {

                            setCurrentPage(item);

                            window.scrollTo({
                              top: 0,
                              behavior: "smooth"
                            });

                          }}
                          className={`pageBtn ${
                            item === safeCurrentPage
                              ? styles.activePage
                              : ""
                          }`}
                        >
                          {item}
                        </button>

                      )

                    ))}


                  {/* NEXT */}

                  <button
                    type="button"
                    disabled={
                      safeCurrentPage ===
                      totalPages
                    }
                    onClick={() => {

                      setCurrentPage(
                        safeCurrentPage + 1
                      );

                      window.scrollTo({
                        top: 0,
                        behavior: "smooth"
                      });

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