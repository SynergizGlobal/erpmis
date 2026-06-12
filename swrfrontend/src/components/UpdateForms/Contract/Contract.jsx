import React, { useState, useEffect, useCallback } from "react";
import Select from "react-select";
import styles from './Contract.module.css';
import { CirclePlus, ChevronLeft, ChevronRight } from "lucide-react";
import { LuCloudDownload } from "react-icons/lu";
import api from "../../../api/axiosInstance";
import { Outlet, useNavigate, useLocation } from "react-router-dom";
import { API_BASE_URL } from "../../../config";
import { MdEditNote } from "react-icons/md";

export default function Contract() {
  const location = useLocation();
  const navigate = useNavigate();
  const [contracts, setContracts] = useState([]);
  const [loadingContracts, setLoadingContracts] = useState(false);

  // Filter options
  const [hodOptions, setHodOptions] = useState([]);
  const [dyHodOptions, setDyHodOptions] = useState([]);
  const [contractorOptions, setContractorOptions] = useState([]);
  const [contractStatusOptions, setContractStatusOptions] = useState([]);
  const [statusOfWorkOptions, setStatusOfWorkOptions] = useState([]);

  const toParam = (val) =>
  Array.isArray(val) ? val.join(",") : val || "";

  // Filter state keys match exactly what JSP sends as POST params to backend
  const [filters, setFilters] = useState({
    designation: [],        // hod_user_id  (JSP: value="val.hod_user_id")
    dy_hod_designation: [], // dy_hod_user_id (JSP: value="val.dy_hod_user_id")
    contractor_id_fk: [],   // contractor_id_fk (JSP: value="val.contractor_id_fk")
    contract_status: [],    // contract_status text
    contract_status_fk: [], // contract_status_fk text
  });

  const [searchQuery, setSearchQuery] = useState("");

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [totalPages, setTotalPages] = useState(1);

  const [loading, setLoading] = useState({
    hod: false,
    dyHod: false,
    contractor: false,
    contractStatus: false,
    statusOfWork: false,
  });

  const [exporting, setExporting] = useState(false);

  const isValidValue = (v) =>
    v !== null && 
    v !== undefined && 
    String(v).trim() !== "" && 
    String(v).toLowerCase() !== "null";  

  const fetchContracts = useCallback(async (currentFilters) => {
    setLoadingContracts(true);
    try {
    
      const params = new URLSearchParams();

      if (currentFilters.designation?.length)
        params.append("designation", toParam(currentFilters.designation));

      if (currentFilters.dy_hod_designation?.length)
        params.append("dy_hod_designation", toParam(currentFilters.dy_hod_designation));

      if (currentFilters.contractor_id_fk?.length)
        params.append("contractor_id_fk", toParam(currentFilters.contractor_id_fk));

      if (currentFilters.contract_status?.length)
        params.append("contract_status", toParam(currentFilters.contract_status));

      if (currentFilters.contract_status_fk?.length)
        params.append("contract_status_fk", toParam(currentFilters.contract_status_fk));


      const res = await api.post(
        `${API_BASE_URL}/contract/ajax/getContracts`,
        params,
        { withCredentials: true }
      );

      if (res.data && Array.isArray(res.data)) {
        // Deduplicate by contract_id
        const seen = new Set();
        const unique = res.data.filter((c) => {
          if (!c.contract_id) return false;
          if (seen.has(c.contract_id)) return false;
          seen.add(c.contract_id);
          return true;
        });
        setContracts(unique);
      } else {
        setContracts([]);
      }
    } catch (err) {
      console.error("Error fetching contracts:", err);
      setContracts([]);
    } finally {
      setLoadingContracts(false);
    }
  }, []);

  
  const fetchFilterOptions = async (filters) => {
    try {
      const designation = toParam(filters.designation);
      const dy_hod = toParam(filters.dy_hod_designation);
      const contractor = toParam(filters.contractor_id_fk);
      const contract_status = toParam(filters.contract_status);
      const contract_status_fk = toParam(filters.contract_status_fk);

      setLoading({ hod: true, dyHod: true, contractor: true, contractStatus: true, statusOfWork: true });

      const [hodRes, dyHodRes, contractorRes, contractStatusRes, statusOfWorkRes] =
        await Promise.all([

          // ✅ HOD — filtered by everyone EXCEPT itself (designation)
          api.get(`${API_BASE_URL}/contract/ajax/getDesignationsFilterListInContract`, {
            params: {
              dy_hod_designation: dy_hod,
              contractor_id_fk:   contractor,
              contract_status:    contract_status,
              contract_status_fk: contract_status_fk,
            },
          }),

          // ✅ Dy HOD — filtered by everyone EXCEPT itself (dy_hod_designation)
          api.get(`${API_BASE_URL}/contract/ajax/getDyHODDesignationsFilterListInContract`, {
            params: {
              designation:        designation,
              contractor_id_fk:   contractor,
              contract_status:    contract_status,
              contract_status_fk: contract_status_fk,
            },
          }),

          // ✅ Contractor — filtered by everyone EXCEPT itself (contractor_id_fk)
          api.get(`${API_BASE_URL}/contract/ajax/getContractorsFilterListInContract`, {
            params: {
              designation:        designation,
              dy_hod_designation: dy_hod,
              contract_status:    contract_status,
              contract_status_fk: contract_status_fk,
            },
          }),

          // ✅ Contract Status — filtered by everyone EXCEPT itself (contract_status)
          api.get(`${API_BASE_URL}/contract/ajax/getContractStatusFilterListInContract`, {
            params: {
              designation:        designation,
              dy_hod_designation: dy_hod,
              contractor_id_fk:   contractor,
              contract_status_fk: contract_status_fk,
            },
          }),

          // ✅ Status of Work — filtered by everyone EXCEPT itself (contract_status_fk)
          api.get(`${API_BASE_URL}/contract/ajax/getStatusFilterListInContract`, {
            params: {
              designation:        designation,
              dy_hod_designation: dy_hod,
              contractor_id_fk:   contractor,
              contract_status:    contract_status,
            },
          }),
        ]);

		if (hodRes.data && Array.isArray(hodRes.data)) {
		  console.log("HOD sample:", hodRes.data[0]);
		  setHodOptions(hodRes.data
		    .filter((item) => 
		      item.hod_user_id !== null && 
		      item.hod_user_id !== undefined && 
		      String(item.hod_user_id).trim() !== "" &&
		      String(item.hod_user_id).toLowerCase() !== "null" &&  
		      item.hod_name !== null &&                          
		      item.hod_name !== undefined &&
		      String(item.hod_name).toLowerCase() !== "null" 
		    )
		    .filter((item, i, arr) => arr.findIndex((x) => x.hod_user_id === item.hod_user_id) === i)
		    .map((item) => ({ value: item.hod_user_id, label: `${item.designation} - ${item.hod_name}` }))
		  );
		}

      if (dyHodRes.data && Array.isArray(dyHodRes.data)) {
        setDyHodOptions(dyHodRes.data
          .filter((item) => isValidValue(item.dy_hod_user_id))
          .filter((item, i, arr) => arr.findIndex((x) => x.dy_hod_user_id === item.dy_hod_user_id) === i)
          .map((item) => ({ value: item.dy_hod_user_id,label: `${item.dy_hod_designation} - ${item.dy_hod_name}` }))
        );
      }

      if (contractorRes.data && Array.isArray(contractorRes.data)) {
        setContractorOptions(contractorRes.data
          .filter((item) => isValidValue(item.contractor_id_fk))
          .filter((item, i, arr) => arr.findIndex((x) => x.contractor_id_fk === item.contractor_id_fk) === i)
          .map((item) => ({
            value: item.contractor_id_fk,
            label: `${item.contractor_id_fk}${item.contractor_name ? " - " + item.contractor_name : ""}`,
          }))
        );
      }

      if (contractStatusRes.data && Array.isArray(contractStatusRes.data)) {
        setContractStatusOptions(contractStatusRes.data
          .filter((item) => isValidValue(item.contract_status))
          .filter((item, i, arr) => arr.findIndex((x) => x.contract_status === item.contract_status) === i)
          .map((item) => ({ value: item.contract_status, label: item.contract_status }))
        );
      }

      if (statusOfWorkRes.data && Array.isArray(statusOfWorkRes.data)) {
        setStatusOfWorkOptions(statusOfWorkRes.data
          .filter((item) => isValidValue(item.contract_status_fk))
          .filter((item, i, arr) => arr.findIndex((x) => x.contract_status_fk === item.contract_status_fk) === i)
          .map((item) => ({ value: item.contract_status_fk, label: item.contract_status_fk }))
        );
      }

    } catch (err) {
      console.error("Error fetching filter options:", err);
    } finally {
      setLoading({ hod: false, dyHod: false, contractor: false, contractStatus: false, statusOfWork: false });
    }
  };
  // ─── Initial load ─────────────────────────────────────────────────────────────
  useEffect(() => {
    fetchFilterOptions(filters);
  }, [
    filters.designation,
    filters.dy_hod_designation,
    filters.contractor_id_fk,
    filters.contract_status,
    filters.contract_status_fk,
	location
  ]);
  // ─── Re-fetch from server when filters change (matches JSP behavior) ──────────
  useEffect(() => {
    setCurrentPage(1);
    fetchContracts(filters);
  }, [filters,location]);

  // ─── Filter handlers ──────────────────────────────────────────────────────────
  const handleFilterChange = (name, value) => {
    setFilters((prev) => ({ ...prev, [name]: value || [] }));
  };

  const handleClearFilters = () => {
    setFilters({
      designation: [],
      dy_hod_designation: [],
      contractor_id_fk: [],
      contract_status: [],
      contract_status_fk: [],
    });
    setSearchQuery("");
    setCurrentPage(1);
  };

  const handleAdd = () => navigate("add-contract-form");

  const handleEdit = (contract) => {
    navigate("add-contract-form", {
      state: { contractId: contract.contract_id, isEdit: true },
    });
  };

  // ─── Export (matches JSP exportContract form submit) ──────────────────────────
  const handleExport = async () => {
    setExporting(true);
    try {
      const formData = new FormData();
      if (filters.designation)
        formData.append("designation", filters.designation);
      if (filters.dy_hod_designation)
        formData.append("dy_hod_designation", filters.dy_hod_designation);
      if (filters.contractor_id_fk)
        formData.append("contractor_id_fk", filters.contractor_id_fk);
      if (filters.contract_status)
        formData.append("contract_status", filters.contract_status);
      if (filters.contract_status_fk)
        formData.append("contract_status_fk", filters.contract_status_fk);
      if (searchQuery)
        formData.append("searchStr", searchQuery);

      const response = await api.post(
        `${API_BASE_URL}/contract/export-contract`,
        formData,
        { withCredentials: true, responseType: "blob" }
      );

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a");
      link.href = url;
      const timestamp = new Date()
        .toISOString()
        .replace(/[:.]/g, "-")
        .slice(0, -5);
      link.setAttribute("download", `Contract_${timestamp}.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Error exporting contracts:", error);
      alert("Failed to export contracts. Please try again.");
    } finally {
      setExporting(false);
    }
  };

  // ─── Client-side search only (server handles all filter logic) ────────────────
  const getFilteredContracts = () => {
    if (!contracts || contracts.length === 0) return [];
    if (!searchQuery.trim()) return contracts;

    const query = searchQuery.toLowerCase().trim();
    return contracts.filter(
      (c) =>
        (c.project_name && c.project_name.toLowerCase().includes(query)) ||
        (c.contract_id &&
          c.contract_id.toString().toLowerCase().includes(query)) ||
        (c.contract_short_name &&
          c.contract_short_name.toLowerCase().includes(query)) ||
        (c.contractor_name &&
          c.contractor_name.toLowerCase().includes(query)) ||
        (c.department_name &&
          c.department_name.toLowerCase().includes(query)) ||
        (c.designation && c.designation.toLowerCase().includes(query)) ||
        (c.dy_hod_designation &&
          c.dy_hod_designation.toLowerCase().includes(query)) ||
        (c.modified_date && c.modified_date.toLowerCase().includes(query)) ||
        (c.status && c.status.toLowerCase().includes(query)) ||
        (c.contract_status && c.contract_status.toLowerCase().includes(query))
    );
  };

  const filteredContracts = getFilteredContracts();

  // ─── Pagination ───────────────────────────────────────────────────────────────
  useEffect(() => {
    const total = Math.ceil(filteredContracts.length / itemsPerPage);
    setTotalPages(total || 1);
    if (currentPage > total && total > 0) setCurrentPage(1);
  }, [filteredContracts.length, itemsPerPage]);

  const getCurrentPageItems = () => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredContracts.slice(start, start + itemsPerPage);
  };

  const handlePageChange = (page) => {
    if (page >= 1 && page <= totalPages) setCurrentPage(page);
  };

  const handleItemsPerPageChange = (e) => {
    setItemsPerPage(parseInt(e.target.value));
    setCurrentPage(1);
  };

  const getPageNumbers = () => {
    const pages = [];
    const max = 5;
    if (totalPages <= max) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      let start = Math.max(1, currentPage - 2);
      let end = Math.min(totalPages, currentPage + 2);
      if (currentPage <= 3) {
        start = 1;
        end = max;
      } else if (currentPage >= totalPages - 2) {
        start = totalPages - max + 1;
        end = totalPages;
      }
      for (let i = start; i <= end; i++) pages.push(i);
      if (start > 1) { pages.unshift("..."); pages.unshift(1); }
      if (end < totalPages) { pages.push("..."); pages.push(totalPages); }
    }
    return pages;
  };

  // ─── Filter dropdown config ───────────────────────────────────────────────────
  const filterConfig = [
    {
      key: "designation",
      placeholder: "Select HOD",
      options: hodOptions,
      isLoading: loading.hod,
    },
    {
      key: "dy_hod_designation",
      placeholder: "Select Dy HOD",
      options: dyHodOptions,
      isLoading: loading.dyHod,
    },
    {
      key: "contractor_id_fk",
      placeholder: "Select Contractor",
      options: contractorOptions,
      isLoading: loading.contractor,
    },
    {
      key: "contract_status",
      placeholder: "Select Contract Status",
      options: contractStatusOptions,
      isLoading: loading.contractStatus,
    },
    {
      key: "contract_status_fk",
      placeholder: "Select Status of Work",
      options: statusOfWorkOptions,
      isLoading: loading.statusOfWork,
    },
  ];

  const isDesignDrawingForm = location.pathname.endsWith("/add-contract-form");
  const currentPageItems = getCurrentPageItems();

  return (
    <div className={styles.container}>
      {!isDesignDrawingForm && (
        <div className="pageHeading">
          <h2>Contract</h2>
          <div className="rightBtns">
            <button className="btn btn-primary" onClick={handleAdd}>
              <CirclePlus size={16} /> Add
            </button>
            <button
              className="btn btn-primary"
              onClick={handleExport}
              disabled={exporting}
            >
              <LuCloudDownload size={16} />
              {exporting ? "Exporting..." : "Export"}
            </button>
          </div>
        </div>
      )}

      {!isDesignDrawingForm && (
        <div className="innerPage">

          {/* Filter Row */}
          <div className={styles.filterRow}>
            {filterConfig.map(({ key, placeholder, options, isLoading }) => (
              <div className="filterOptions" key={key}>
                <Select
                  isMulti
                  options={options}
                  classNamePrefix="react-select"
                  value={options.filter((opt) => filters[key]?.includes(opt.value))}
                  onChange={(selectedOptions) =>
                    handleFilterChange(key, selectedOptions ? selectedOptions.map((opt) => opt.value) : [])
                  }
                  placeholder={placeholder}
                  isSearchable
                  isClearable
                  isLoading={isLoading}
                  loadingMessage={() => "Loading options..."}
                  noOptionsMessage={() => "No options available"}
                  styles={{
                    control: (base) => ({
                      ...base,
                      minHeight: "32px",
                      borderColor: "#ced4da",
                      boxShadow: "none",
                      "&:hover": { borderColor: "#86b7fe" },
                    }),
                    dropdownIndicator: (base) => ({
                      ...base,
                      padding: "2px 6px",
                    }),
                    valueContainer: (base) => ({
                      ...base,
                      padding: "0 6px",
                    }),
                    menu: (base) => ({
                      ...base,
                      zIndex: 9999,
                    }),
                  }}
                />
              </div>
            ))}
            <button
              className="btn btn-2 btn-primary"
              onClick={handleClearFilters}
            >
              Clear Filters
            </button>
          </div>

          {/* Show entries + Search */}
          <div className={styles.tableControls}>
            <div className="showEntriesCount">
              <label>Show </label>
              <select value={itemsPerPage} onChange={handleItemsPerPageChange}>
                {[5, 10, 20, 50, 100].map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
              <span> entries</span>
            </div>
            <div className={styles.searchWrapper}>
              <input
                type="text"
                placeholder="Search contracts..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                className={styles.searchInput}
              />
              <span className={styles.searchIcon}>🔍</span>
            </div>
          </div>

          {/* Table */}
          <div className={`dataTable ${styles.tableWrapper}`}>
            {loadingContracts ? (
              <div style={{ textAlign: "center", padding: "20px" }}>
                Loading contracts...
              </div>
            ) : (
              <>
                {searchQuery && filteredContracts.length > 0 && (
                  <div className={styles.searchSummary}>
                    Found {filteredContracts.length} result(s) for "{searchQuery}"
                  </div>
                )}

                <table className={styles.projectTable}>
                  <thead>
                    <tr>
                      <th>Project</th>
                      <th>Contract ID</th>
                      <th>Contract Name</th>
                      <th>Contractor Name</th>
                      <th>Department</th>
                      <th>HOD</th>
                      <th>Dy HOD</th>
                      <th>Last Update</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {currentPageItems.length > 0 ? (
                      currentPageItems.map((contract, index) => (
                        <tr key={contract.contract_id || index}>
                          <td>{contract.project_name || contract.project_id_fk}</td>
                          <td>{contract.contract_id}</td>
                          <td>{contract.contract_short_name}</td>
                          <td>{contract.contractor_name}</td>
                          <td>{contract.department_name}</td>
                          <td>{contract.designation}</td>
                          <td>{contract.dy_hod_designation}</td>
                          <td>{contract.modified_date}</td>
                          <td>
                            <button
                              className="btn btn-sm btn-outline-primary"
                              onClick={() => handleEdit(contract)}
                            >
                              <MdEditNote size="22" />
                            </button>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td
                          colSpan="9"
                          style={{ textAlign: "center", padding: "20px" }}
                        >
                          {contracts.length === 0
                            ? "No contracts found"
                            : searchQuery
                            ? `No contracts found matching "${searchQuery}"`
                            : "No contracts match the selected filters"}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>

                {/* Pagination */}
                {filteredContracts.length > 0 && (
                  <div className={styles.tableControls}>
                    <div className={styles.showEntriesInfo}>
                      Showing {(currentPage - 1) * itemsPerPage + 1} to{" "}
                      {Math.min(
                        currentPage * itemsPerPage,
                        filteredContracts.length
                      )}{" "}
                      of {filteredContracts.length} entries
                    </div>
                    <div className={styles.pagination}>
                      <button
                        onClick={() => handlePageChange(currentPage - 1)}
                        disabled={currentPage === 1}
                        className={currentPage === 1 ? styles.disabled : ""}
                      >
                        <ChevronLeft size={16} />
                      </button>
                      {getPageNumbers().map((page, index) => (
                        <React.Fragment key={index}>
                          {page === "..." ? (
                            <span className={styles.ellipsis}>...</span>
                          ) : (
                            <button
                              onClick={() => handlePageChange(page)}
                              className={
                                currentPage === page ? styles.active : ""
                              }
                            >
                              {page}
                            </button>
                          )}
                        </React.Fragment>
                      ))}
                      <button
                        onClick={() => handlePageChange(currentPage + 1)}
                        disabled={currentPage === totalPages}
                        className={
                          currentPage === totalPages ? styles.disabled : ""
                        }
                      >
                        <ChevronRight size={16} />
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}
      <Outlet />
    </div>
  );
}