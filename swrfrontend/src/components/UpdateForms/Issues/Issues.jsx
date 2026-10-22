import React, { useContext, useState, useEffect, useCallback  } from "react";
import { RefreshContext } from "../../../context/RefreshContext";
import Select from "react-select";
import styles from './Issues.module.css';
import { CirclePlus } from "lucide-react";
import { LuCloudDownload } from "react-icons/lu";
import api from "../../../api/axiosInstance";
import { Outlet, useNavigate, useLocation } from "react-router-dom"; 
import { API_BASE_URL } from "../../../config";

import * as XLSX from "xlsx";

import { MdEditNote } from "react-icons/md";

export default function Issues({}) {
	
	
    const location = useLocation();
    const navigate = useNavigate();
    const { refresh } = useContext(RefreshContext);
	const [issues, setIssues] = useState([]); // raw issues from backend
	const [loading, setLoading] = useState(false);
	const [pageSize, setPageSize] = useState(10);

	// UI state: search, pagination
	const [search, setSearch] = useState("");
	const [page, setPage] = useState(Number(localStorage.getItem("issuesPageNo")) || 1);
	const [perPage, setPerPage] = useState(10);
	
	const isIssueForm = location.pathname.endsWith("/issuesform");


	const [filters, setFilters] = useState({
	  contract: [],
	  hod: [],
	  department: [],
	  category: [],
	  status: [],
	  organization: [],
	});

	const [filterOptions, setFilterOptions] = useState({
	  contract: [],
	  hod: [],
	  department: [],
	  category: [],
	  status: [],
	  organization: [],
	});
	
	const sanitizeParam = (v) => {
	  if (v === null || v === undefined) return "";
	  if (Array.isArray(v)) return v.join(",");
	  return String(v);
	};
	
	const loadContractOptions = async () => {
	  try {
	    const res = await api.post(
	      `${API_BASE_URL}/issue/ajax/getContractsListFilterInIssue`,
	      {
	        contract_id_fk: "",
	        department_fk: "",
	        category_fk: "",
	        status_fk: "",
	        hod: "",
	      }
	    );

	    const data = res.data || [];

	    setFilterOptions((prev) => ({
	      ...prev,
	      contract: data.map((v) => ({
	        value: v.contract_id_fk,
	        label: v.contract_short_name?.trim() || v.contract_id_fk,
	      })),
	    }));
	  } catch (e) {
	    console.error("loadContractOptions error", e);
	  }
	};
	
	
	
	const loadHodOptions = async () => {
	  try {
	    const res = await api.post(
	      `${API_BASE_URL}/issue/ajax/getHODListFilterInIssue`,
	      {
	        contract_id_fk: sanitizeParam(filters.contract),
	        department_fk: sanitizeParam(filters.department),
	        category_fk: sanitizeParam(filters.category),
	        status_fk: sanitizeParam(filters.status),
	        hod: "",
	      }
	    );

	    const data = res.data || [];

	    setFilterOptions((prev) => ({
	      ...prev,
	      hod: data.map((v) => ({
	        value: v.hod_user_id_fk,
	        label: v.user_name + "-" + v.designation,
	      })),
	    }));
	  } catch (e) {
	    console.error("loadHodOptions error", e);
	  }
	};
	
	
	const loadDepartmentOptions = async () => {
	  try {
	    const res = await api.post(
	      `${API_BASE_URL}/issue/ajax/getDepartmentsListFilterInIssue`,
	      {
	        contract_id_fk: sanitizeParam(filters.contract),
	        department_fk: "",
	        category_fk: sanitizeParam(filters.category),
	        status_fk: sanitizeParam(filters.status),
	        hod: sanitizeParam(filters.hod),
	      }
	    );

	    const data = res.data || [];

	    setFilterOptions((prev) => ({
	      ...prev,
	      department: data.map((v) => ({
	        value: v.department_fk,
	        label: v.department_name,
	      })),
	    }));
	  } catch (e) {
	    console.error("loadDepartmentOptions error", e);
	  }
	};
	
	
	const loadCategoryOptions = async () => {
	  try {
	    const res = await api.post(
	      `${API_BASE_URL}/issue/ajax/getCategoryListFilterInIssue`,
	      {
	        contract_id_fk: sanitizeParam(filters.contract),
	        department_fk: sanitizeParam(filters.department),
	        category_fk: "",
	        status_fk: sanitizeParam(filters.status),
	        hod: sanitizeParam(filters.hod),
	      }
	    );

	    const data = res.data || [];

	    setFilterOptions((prev) => ({
	      ...prev,
	      category: data.map((v) => ({
	        value: v.category_fk,
	        label: v.category_fk,
	      })),
	    }));
	  } catch (e) {
	    console.error("loadCategoryOptions error", e);
	  }
	};
	
	
	const loadStatusOptions = async () => {
	  try {
	    const res = await api.post(
	      `${API_BASE_URL}/issue/ajax/getStatusListFilterInIssue`,
	      {
	        contract_id_fk: sanitizeParam(filters.contract),
	        department_fk: sanitizeParam(filters.department),
	        category_fk: sanitizeParam(filters.category),
	        status_fk: "",
	        hod: sanitizeParam(filters.hod),
	      }
	    );

	    const data = res.data || [];

	    setFilterOptions((prev) => ({
	      ...prev,
	      status: data.map((v) => ({
	        value: v.status_fk,
	        label: v.status_fk,
	      })),
	    }));
	  } catch (e) {
	    console.error("loadStatusOptions error", e);
	  }
	};
	
	
	// Responsible Organization options = Contractor Specialization list (not tied to other filters).
	const loadOrganizationOptions = async () => {
	  try {
	    const res = await api.post(`${API_BASE_URL}/issue/ajax/getResponsibleOrganizationListFilterInIssue`);
	    const data = res.data || [];
	    setFilterOptions((prev) => ({
	      ...prev,
	      organization: data.map((v) => ({ value: v.other_organization, label: v.other_organization })),
	    }));
	  } catch (e) {
	    console.error("loadOrganizationOptions error", e);
	  }
	};

	useEffect(() => {
	  loadContractOptions(); // once
	  loadOrganizationOptions();
	}, [location]);

	// useEffect(() => {
	//   loadHodOptions();
	//   loadDepartmentOptions();
	//   loadCategoryOptions();
	//   loadStatusOptions();
	// }, [filters.contract, filters.department, filters.category, filters.status, filters.hod]);

	useEffect(() => {
	loadHodOptions();
	loadDepartmentOptions();
	}, [filters.contract,location]);

	useEffect(() => {
	loadCategoryOptions();
	}, [filters.contract, filters.department,location]);

	useEffect(() => {
	loadStatusOptions();
	}, [filters.contract, filters.department, filters.category,location]);

	useEffect(() => {
	fetchIssues(false);
	}, [filters,location]);
	
	const handleFilterChange = (key, value) => {
	  setFilters((prev) => {
	    const updated = { ...prev, [key]: value };

	    // Reset dependent filters
	    if (key === "contract") {
	      updated.department = [];
	      updated.category = [];
	      updated.status = [];
	      updated.hod = [];
	    }

	    if (key === "department") {
	      updated.category = [];
	      updated.status = [];
	    }

		if (key === "category") {
			updated.status = [];
		}

	    return updated;
	  });
	};
	
	
	// useEffect(() => {
	//   loadContractOptions(); // once
	// }, []);

	// useEffect(() => {
	//   loadHodOptions();
	//   loadDepartmentOptions();
	//   loadCategoryOptions();
	//   loadStatusOptions();
	// }, [filters.contract, filters.department, filters.category, filters.status, filters.hod]);

	const fetchIssues = useCallback(
	  async (keepPage = true) => {
	    setLoading(true);

	    try {
	      const params = {
	        contract_id_fk: sanitizeParam(filters.contract),
	        department_fk: sanitizeParam(filters.department),
	        category_fk: sanitizeParam(filters.category),
	        status_fk: sanitizeParam(filters.status),
	        hod: sanitizeParam(filters.hod),
	        other_organization: sanitizeParam(filters.organization),
	      };

	      const res = await api.post(
	        `${API_BASE_URL}/issue/ajax/getIssuesList`,
	        params,
	        { withCredentials: true }
	      );

	      const data = res.data || [];

	      setIssues(data);

	      // Reset page if filters changed
	      if (!keepPage) {
	        setPage(1);
	      }
	    } catch (err) {
	      console.error("fetchIssues error", err);
	    } finally {
	      setLoading(false);
	    }
	  },
	  [filters]
	);
	
	
	
	useEffect(() => {
	  // load dropdowns first
	  loadContractOptions();
	}, [location]);
	
	

	// also re-fetch when filters change (the JSP triggered getIssues after filter changes)
	useEffect(() => {
	  // Whenever filters change due to user action, fetch issues (do not overwrite page)
	  fetchIssues(false);
	}, [filters.contract, filters.hod, filters.department, filters.category, filters.status, filters.organization]);

	// SEARCH + PAGINATION derived lists
	const filteredIssues = issues.filter((c) => {
	  const text = search.trim().toLowerCase();
	  if (!text) return true;

	  // try matching several fields similar to your earlier code
	  return (
	    (c.issue_id || "").toString().toLowerCase().includes(text) ||
	    (c.title || "").toLowerCase().includes(text) ||
	    (c.other_org_resposible_person_name || "").toLowerCase().includes(text) ||
	    (c.other_organization || "").toLowerCase().includes(text) ||
	    (c.location || "").toLowerCase().includes(text) ||
	    (c.status_fk || "").toLowerCase().includes(text)
	  );
	});

	// pagination (page is 1-based)
	const totalRecords = filteredIssues.length;
	const totalPages = Math.max(1, Math.ceil(totalRecords / perPage));
	const currentPage = Math.min(Math.max(1, page), totalPages);
	const paginatedIssues = filteredIssues.slice((currentPage - 1) * perPage, currentPage * perPage);

	// UI handlers


	const clearAllFiltersAndSearch = () => {
	  setFilters({ contract: [], hod: [], department: [], category: [], status: [], organization: [] });
	  setSearch("");
	  localStorage.setItem("issueFilters", "");
	  localStorage.setItem("issuesPageNo", "0");
	  fetchIssues();
	};

	const getIssue = (issueId) => {
	  navigate(`/issuesform`, { state: { issueId } });
	};
  

	  

	const handleExport = () => {
	  if (!issues || issues.length === 0) {
	    alert("No data to export");
	    return;
	  }

	  const form = document.getElementById("exportIssueForm");

	  document.getElementById("exportContract").value   = filters.contract   || "";
	  document.getElementById("exportHod").value        = filters.hod        || "";
	  document.getElementById("exportDepartment").value = filters.department || "";
	  document.getElementById("exportCategory").value   = filters.category   || "";
	  document.getElementById("exportStatus").value     = filters.status     || "";
	  document.getElementById("exportOrganization").value = filters.organization || "";
	  document.getElementById("exportSearch").value     = search             || "";

	  form.submit();
	};


	  const handleAdd = () => navigate("issuesform");
	  const handleEdit = (issueId) => {
	    navigate("issuesform", { state: { issue_id: issueId } });
	  };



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
	  		<div style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
	  			<button
	  				disabled={page === 1}
	  				onClick={() => setPageFn(page - 1)}
	  				className="pageBtn"
	  			>
	  				‹
	  			</button>

	  			{pages.map((item, idx) =>
	  				item === "..." ? (
	  					<span key={`ellipsis-${idx}`} style={{ padding: "0 6px" }}>
	  						...
	  					</span>
	  				) : (
	  					<button
	  						key={`page-${item}`}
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
	  		</div>
	  	);
	  };
	

	
  return (
    <div className={styles.container}>
	<form
	  id="exportIssueForm"
	  action={`${API_BASE_URL}/issue/export-issues`}
	  method="POST"
	  style={{ display: "none" }}
	>
	  <input type="hidden" id="exportContract"   name="contract" />
	  <input type="hidden" id="exportHod"        name="hod" />
	  <input type="hidden" id="exportDepartment" name="department_fk" />
	  <input type="hidden" id="exportCategory"   name="category_fk" />
	  <input type="hidden" id="exportStatus"     name="status_fk" />
	  <input type="hidden" id="exportOrganization" name="other_organization" />
	  <input type="hidden" id="exportSearch"     name="search" />
	</form>


      { !isIssueForm &&(
            <div className="pageHeading">
              <h2>Issue</h2>
              <div  className="rightBtns">
                <button className="btn btn-primary" onClick={handleAdd}>
                  <CirclePlus size={16} /> Add
                </button>
            <button className="btn btn-primary" onClick={handleExport}>
              <LuCloudDownload size={16} /> Export
            </button>
              </div>
            </div>
            )}
			
			
			{!isIssueForm && (
				<div className={styles.filterRow}>
							  {Object.keys(filters).map((key) => {
							    // fetch dropdown options dynamically
							    const options = filterOptions[key] || [];

							    // Friendly labels for UI
							    const labelMap = {
							      contract: "Contract",
							      hod: "HOD",
							      department: "Department",
							      category: "Category",
							      status: "Status",
							      organization: "Organization", // Responsible Organization; short so the row stays on one line
							    };

							    // React-select needs the selected value object
							    const selectedOption =
							      options.find((opt) => opt.value === filters[key]) ||
							      null; // allow placeholder to show

							    return (
							      <div className="filterOptions" key={key} style={{ minWidth: 160 }}>
							        <Select
										isMulti
										options={options}
										classNamePrefix="react-select"
										value={options.filter(opt => filters[key]?.includes(opt.value))}
										onChange={(opts) =>
											handleFilterChange(
											key,
											opts ? opts.map(o => o.value) : []
											)
										}
										placeholder={`Select ${labelMap[key]}`}
										isSearchable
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
							    );
							  })}

							  {/* Clear filter button */}
							  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
							    <button
							      className="btn btn-2 btn-primary"
							      type="button"
							      onClick={clearAllFiltersAndSearch}
							    >
							      Clear Filter
							    </button>
							  </div>
							</div>
			)}
			
			

            
            {/* Filters */}
            {!isIssueForm && (
              
              <div className="innerPage">
                 {/* Search + Entries Row */}
              <div className={styles.tableTopRow}>
          <div className="showEntriesCount">
                        <label>Show </label>
                        <select
                          value={perPage}
                          onChange={(e) => { setPerPage(Number(e.target.value));
							setPageSize(Number(e.target.value));
							 setPage(1); }}
                        >
                          {[5, 10, 20, 50, 100].map((size) => (
                            <option key={size} value={size}>{size}</option>
                          ))}
                        </select>
                        <span> entries</span>
                      </div>
                <div className={styles.searchWrapper}>
                  <input
                    type="text"
                    placeholder="Search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className={styles.searchInput}
                  />
                  <span className={styles.searchIcon}>🔍</span>
                </div>
              </div>
                
                <div className={`dataTable ${styles.tableWrapper}`}>
				<table className={styles.projectTable}>
				  <thead>
				    <tr>
				      <th>Contract</th>
				      <th>Short Description</th>
				      <th>Location</th>
				      <th>Responsible Person</th>
				      <th>Department</th>
				      <th>Issue Status</th>
				      <th>Last Update</th>
				      <th>Actions</th>
				    </tr>
				  </thead>

				  <tbody>
				    {paginatedIssues.length > 0 ? (
				      paginatedIssues.map((issue, index) => (
				        <tr key={index}>
				          <td>
				            {issue.contract_short_name?.trim()
				              ? issue.contract_short_name
				              : issue.contract_id_fk}
				          </td>

				          <td>{issue.title}</td>
				          <td>{issue.location}</td>
				          <td>{issue.other_org_resposible_person_name}</td>
				          <td>{issue.other_organization}</td>
				          <td>{issue.status_fk}</td>
				          <td>{issue.modified_date}</td>
						  <td>
						    <button
						      className="btn btn-sm btn-outline-primary"
						      onClick={() => handleEdit(issue.issue_id)}
						    >
						      <MdEditNote size={22} />
						    </button>
						  </td>

				        </tr>
				      ))
				    ) : (
				      <tr>
				        <td colSpan="9" style={{ textAlign: "center" }}>
				          No records found
				        </td>
				      </tr>
				    )}
				  </tbody>
				</table>

                </div>
                 {/* PAGINATION */}
				 <div className="paginationRow">
				 	<div className="paginationInfo">
				 		Showing {(page - 1) * pageSize + 1} –{" "}
				 		{Math.min(page * pageSize, totalRecords)} of {totalRecords} entires
				 	</div>

				 	<div className="paginationControls">
				 		{renderPageButtons(page, totalPages, setPage)}
				 	</div>
				 </div>

              </div>
            )}
      <Outlet />
    </div>
  );
}