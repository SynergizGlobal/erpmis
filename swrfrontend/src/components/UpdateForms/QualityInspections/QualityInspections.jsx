import React, { useState, useMemo, useEffect } from "react";
import { Outlet, useNavigate, useLocation } from "react-router-dom";
import Select from "react-select";
import styles from "./QualityInspections.module.css";

import { CirclePlus } from "lucide-react";
import { LuCloudDownload } from "react-icons/lu";
import { MdEditNote } from "react-icons/md";
import { API_BASE_URL } from "../../../config";




const formatDate = (dateValue) => {
  if (!dateValue) return "";

  let date;

  // If it's a number (timestamp in milliseconds)
  if (typeof dateValue === "number") {
    date = new Date(dateValue);
  }
  // If it's a string that looks like a date
  else if (typeof dateValue === "string") {
    // Try parsing as ISO date or other formats
    date = new Date(dateValue);
  }
  else {
    return "";
  }

  // Check if date is valid
  if (isNaN(date.getTime())) {
    return dateValue; // Return original if invalid
  }

  // Format as YYYY-MM-DD
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

   return `${day}-${month}-${year}`;
};



export default function QualityInspections() {

  const navigate = useNavigate();
  const location = useLocation();
  

  const isInspectionForm =
    location.pathname.includes("qualityinspectionsform");

  // ---------------- FILTERS ----------------

  const [filters, setFilters] = useState({
    project_id_fk: "",
    section_id_fk: "",
    contract_id_fk: "",
    structure_type_fk: "",
    structure: "",
    inspection_status: "",
  });

  const [filterOptions, setFilterOptions] = useState({
    project: [],
    section: [],
    contract: [],
    structureType: [],
    structure: [],
  });
  
  // ---------------- TABLE DATA ----------------
  const [inspectionData, setInspectionData] = useState([]);
  const [isLoadingData,setLoadingData] = useState(false);

  
  // ======================================================
  // COMMON PAYLOAD
  // ======================================================

  const getPayload = () => {

    // Initial load => {}

    const payload = {};

    if (filters.project_id_fk) {
      payload.project_id_fk = filters.project_id_fk;
    }

    if (filters.section_id_fk) {
      payload.section_id_fk = filters.section_id_fk;
    }

    if (filters.contract_id_fk) {
      payload.contract_id_fk = filters.contract_id_fk;
    }

    if (filters.structure_type_fk) {
      payload.structure_type_fk =
        filters.structure_type_fk;
    }

    if (filters.structure) {
      payload.structure = filters.structure;
    }

    return payload;
  };

  // ======================================================
  // PROJECT FILTER
  // ======================================================

  const fetchProjects = async () => {

    try {

      const res = await fetch(
        `${API_BASE_URL}/quality-inspection/get-project-filter`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(getPayload()),
        }
      );

      const data = await res.json();

      setFilterOptions(prev => ({
        ...prev,
        project: Array.isArray(data)
          ? data
              .filter(item => item?.project_id_fk && item?.project_name)
              .map(item => ({
                value: item.project_id_fk,
                label: item.project_name,
              }))
          : [],
      }));

    } catch (error) {

      console.error(error);
    }
  };

  // ======================================================
  // SECTION FILTER
  // ======================================================

  const fetchSections = async () => {

    try {

      const res = await fetch(
        `${API_BASE_URL}/quality-inspection/get-section-filter`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(getPayload()),
        }
      );

      const data = await res.json();

      setFilterOptions(prev => ({
        ...prev,
        section: Array.isArray(data)
          ? data
              .filter(item => item?.section_id_fk && item?.section_name)
              .map(item => ({
                value: item.section_id_fk,
                label: item.section_name,
              }))
          : [],
      }));

    } catch (error) {

      console.error(error);
    }
  };

  // ======================================================
  // CONTRACT FILTER
  // ======================================================

  const fetchContracts = async () => {

    try {

      const res = await fetch(
        `${API_BASE_URL}/quality-inspection/get-contract-filter`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(getPayload()),
        }
      );

      const data = await res.json();

      setFilterOptions(prev => ({
        ...prev,
        contract: Array.isArray(data)
          ? data
              .filter(item => item?.contract_id_fk && item?.contract_short_name)
              .map(item => ({
                value: item.contract_id_fk,
                label: item.contract_short_name,
              }))
          : [],
      }));

    } catch (error) {

      console.error(error);
    }
  };

  // ======================================================
  // STRUCTURE TYPE FILTER
  // ======================================================

  const fetchStructureTypes = async () => {

    try {

      const res = await fetch(
        `${API_BASE_URL}/quality-inspection/get-structure-type-filter`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(getPayload()),
        }
      );

      const data = await res.json();

      setFilterOptions(prev => ({
        ...prev,
        structureType: Array.isArray(data)
          ? data
              .filter(item => item?.structure_type_fk)
              .map(item => ({
                value: item.structure_type_fk,
                label: item.structure_type_fk,
              }))
          : [],
      }));

    } catch (error) {

      console.error(error);
    }
  };

  // ======================================================
  // STRUCTURE FILTER
  // ======================================================

  const fetchStructures = async () => {

    try {

      const res = await fetch(
        `${API_BASE_URL}/quality-inspection/get-structure-filter`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(getPayload()),
        }
      );

      const data = await res.json();

      setFilterOptions(prev => ({
        ...prev,
        structure: Array.isArray(data)
          ? data
              .filter(item => item?.structure)
              .map(item => ({
                value: item.structure_id,
                label: item.structure,
              }))
          : [],
      }));

    } catch (error) {

      console.error(error);
    }
  };

  // ======================================================
  // GRID DATA
  // ======================================================

  const fetchGridData = async () => {

    try {
		setLoadingData(true);

      const res = await fetch(
        `${API_BASE_URL}/quality-inspection/get-inspection-list`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(getPayload()),
        }
      );

      const data = await res.json();

      setInspectionData(
        Array.isArray(data) ? data : []
      );

    } catch (error) {

      console.error(error);
    }
	finally{
		setLoadingData(false);
	}
  };

  // ======================================================
  // FILTER CHANGE
  // ======================================================

  const handleFilterChange = (key, value) => {

    setFilters(prev => ({
      ...prev,
      [key]: value,
    }));
  };

  // ======================================================
  // CLEAR FILTER
  // ======================================================

  // CLEAR FILTER
  // ======================================================

  const clearFilters = () => {

    setFilters({
      project_id_fk: "",
      section_id_fk: "",
      contract_id_fk: "",
      structure_type_fk: "",
      structure: "",
    });

    setSearch("");
    setPage(1);
  };

  // ======================================================
  // LOAD ALL DYNAMIC DATA
  // ======================================================

  useEffect(() => {

    const loadData = async () => {

      await Promise.all([
        fetchProjects(),
        fetchSections(),
        fetchContracts(),
        fetchStructureTypes(),
        fetchStructures(),
        fetchGridData(),
      ]);
    };

    loadData();

  }, [filters, location]);
  
  

  // ---------------- SEARCH ----------------

  const [search, setSearch] = useState("");

  // ---------------- PAGINATION ----------------

  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);



  // ======================================================
  // FILTERED DATA
  // ======================================================

  // ======================================================
  // FILTERED DATA
  // ======================================================

  const filteredData = useMemo(() => {

    return inspectionData.filter((row) => {

      const searchText = search.toLowerCase();

      return (

        row.inspection_no?.toString().toLowerCase().includes(searchText) ||

        row.project_name?.toLowerCase().includes(searchText) ||

        row.section_name?.toLowerCase().includes(searchText) ||

        row.contract_short_name?.toLowerCase().includes(searchText) ||

        row.structure_type_fk?.toString().toLowerCase().includes(searchText) ||

        row.structure?.toLowerCase().includes(searchText) ||

        row.item_name?.toLowerCase().includes(searchText) ||

        row.location?.toLowerCase().includes(searchText) ||

        row.sub_category?.toLowerCase().includes(searchText) ||

        row.ncr_compliance?.toLowerCase().includes(searchText) ||

        row.ncr_date?.toString().toLowerCase().includes(searchText) ||

        row.inspection_closed_on?.toString().toLowerCase().includes(searchText) ||

        row.inspection_status?.toLowerCase().includes(searchText)

      );

    });

  }, [inspectionData, search]);

  // ---------------- PAGINATION DATA ----------------

  const totalRecords = filteredData.length;
  const totalPages = Math.ceil(totalRecords / perPage);

  const paginatedData = filteredData.slice(
    (page - 1) * perPage,
    page * perPage
  );

  // ---------------- BUTTONS ----------------

  const handleAdd = () => {
    navigate("qualityinspectionsform");
  };

  const handleEdit = (inspectionId) => {
    navigate(`qualityinspectionsform/${inspectionId}`);
  };


  // ---------------- UI ----------------

  return (
    <div className={styles.container}>

      {!isInspectionForm && (
        <>
          {/* PAGE HEADER */}

          <div className="pageHeading">
            <h2>Quality Inspections</h2>

            <div className="rightBtns">

              <button
                className="btn btn-primary"
                onClick={handleAdd}
              >
                <CirclePlus size={16} />
                Add
              </button>
            </div>
          </div>

		  {/* FILTERS */}

		  <div className={styles.filterRow}>

		    {/* PROJECT */}

		    <div
		      className="filterOptions"
		      style={{ minWidth: 180 }}
		    >

		      <Select
		        options={filterOptions.project}
		        classNamePrefix="react-select"
		        value={
		          filterOptions.project.find(
		            (opt) =>
		              opt.value === filters.project_id_fk
		          ) || null
		        }
		        onChange={(opt) =>
		          handleFilterChange(
		            "project_id_fk",
		            opt ? opt.value : ""
		          )
		        }
		        placeholder="Select Project"
		        isSearchable
		        isClearable
		      />

		    </div>

		    {/* SECTION */}

		    <div
		      className="filterOptions"
		      style={{ minWidth: 180 }}
		    >

		      <Select
		        options={filterOptions.section}
		        classNamePrefix="react-select"
		        value={
		          filterOptions.section.find(
		            (opt) =>
		              opt.value === filters.section_id_fk
		          ) || null
		        }
		        onChange={(opt) =>
		          handleFilterChange(
		            "section_id_fk",
		            opt ? opt.value : ""
		          )
		        }
		        placeholder="Select Section"
		        isSearchable
		        isClearable
		      />

		    </div>

		    {/* CONTRACT */}

		    <div
		      className="filterOptions"
		      style={{ minWidth: 180 }}
		    >

		      <Select
		        options={filterOptions.contract}
		        classNamePrefix="react-select"
		        value={
		          filterOptions.contract.find(
		            (opt) =>
		              opt.value === filters.contract_id_fk
		          ) || null
		        }
		        onChange={(opt) =>
		          handleFilterChange(
		            "contract_id_fk",
		            opt ? opt.value : ""
		          )
		        }
		        placeholder="Select Contract"
		        isSearchable
		        isClearable
		      />

		    </div>

		    {/* STRUCTURE TYPE */}

		    <div
		      className="filterOptions"
		      style={{ minWidth: 180 }}
		    >

		      <Select
		        options={filterOptions.structureType}
		        classNamePrefix="react-select"
		        value={
		          filterOptions.structureType.find(
		            (opt) =>
		              opt.value === filters.structure_type_fk
		          ) || null
		        }
		        onChange={(opt) =>
		          handleFilterChange(
		            "structure_type_fk",
		            opt ? opt.value : ""
		          )
		        }
		        placeholder="Select Structure Type"
		        isSearchable
		        isClearable
		      />

		    </div>

		    {/* STRUCTURE */}

		    <div
		      className="filterOptions"
		      style={{ minWidth: 180 }}
		    >

		      <Select
		        options={filterOptions.structure}
		        classNamePrefix="react-select"
		        value={
		          filterOptions.structure.find(
		            (opt) =>
		              opt.value === filters.structure
		          ) || null
		        }
		        onChange={(opt) =>
		          handleFilterChange(
		            "structure",
		            opt ? opt.value : ""
		          )
		        }
		        placeholder="Select Structure"
		        isSearchable
		        isClearable
		      />

		    </div>

		    {/* CLEAR BUTTON */}

		    <button
		      className="btn btn-primary"
		      onClick={clearFilters}
		    >
		      Clear Filter
		    </button>

		  </div>
          {/* TABLE SECTION */}

          <div className="innerPage">

            {/* TOP BAR */}

            <div className={styles.tableTopRow}>

              <div className="showEntriesCount">
                <label>Show </label>

                <select
                  value={perPage}
                  onChange={(e) => {
                    setPerPage(Number(e.target.value));
                    setPage(1);
                  }}
                >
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
                  placeholder="Search..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className={styles.searchInput}
                />

                <span className={styles.searchIcon}>
                  🔍
                </span>
              </div>

            </div>

            {/* TABLE */}

            <div className={`dataTable ${styles.tableWrapper}`}>

              <table className={styles.projectTable}>

                <thead>
                  <tr>

                    <th>Inspection ID</th>
                    <th>Project</th>
                    <th>Section</th>
                    <th>Contract</th>
                    <th>Structure Type</th>
                    <th>Structure</th>
                    <th>Item</th>
                    <th>Location</th>
                    <th>Test Subcategory</th>
                    <th>NCR Compliance</th>
                    <th>NCR Date</th>
                    <th>Closed On</th>
                    <th>Status</th>
                    <th>View/Edit</th>

                  </tr>
                </thead>

				<tbody>

				  {isLoadingData ? (

				    <tr>
				      <td
				        colSpan="14"
				        style={{ textAlign: "center" }}
				      >
				        Loading..
				      </td>
				    </tr>

				  ) : paginatedData.length > 0 ? (

				    paginatedData.map((row, index) => (

				      <tr key={index}>

				        <td>{row.inspection_no || "-"}</td>
				        <td>{row.project_name || "-"}</td>
				        <td>{row.section_name || "-"}</td>
				        <td>{row.contract_short_name || "-"}</td>
				        <td>{row.structure_type_fk || "-"}</td>
				        <td>{row.structure || "-"}</td>
				        <td>{row.item_name || "-"}</td>
				        <td>{row.location || "-"}</td>
				        <td>{row.sub_category || "-"}</td>
				        <td>{row.ncr_compliance || "-"}</td>

				        <td>
				          {row.ncr_date
				            ? formatDate(row.ncr_date)
				            : "-"}
				        </td>

				        <td>
				          {row.inspection_closed_on
				            ? formatDate(row.inspection_closed_on)
				            : "-"}
				        </td>

				        <td>
				          <span
				            className={
				              row.inspection_status === "Passed"
				                ? styles.completed
				                : styles.pending
				            }
				          >
				            {row.inspection_status}
				          </span>
				        </td>

				        <td>
				          <button
				            className="btn btn-sm btn-outline-primary"
				            onClick={() =>
				              handleEdit(row.inspection_id)
				            }
				          >
				            <MdEditNote size={20} />
				          </button>
				        </td>

				      </tr>
				    ))

				  ) : (

				    <tr>
				      <td
				        colSpan="14"
				        style={{ textAlign: "center" }}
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

              <div className="paginationInfo">
                Showing {(page - 1) * perPage + 1} –
                {Math.min(page * perPage, totalRecords)}
                {" "}of {totalRecords} entries
              </div>

              <div className={styles.paginationControls}>

                <button
                  disabled={page === 1}
                  onClick={() => setPage(page - 1)}
                  className={styles.pageBtn}
                >
                  ‹
                </button>

                {Array.from({ length: totalPages }, (_, i) => i + 1)
                  .filter((p, index, arr) => {

                    // Always show first 2
                    if (p <= 2) return true;

                    // Always show last 2
                    if (p > totalPages - 2) return true;

                    // Show current page and nearby pages
                    if (p >= page - 1 && p <= page + 1) return true;

                    return false;
                  })
                  .reduce((acc, p, index, arr) => {

                    if (index > 0 && p - arr[index - 1] > 1) {
                      acc.push("...");
                    }

                    acc.push(p);

                    return acc;

                  }, [])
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
                        key={item}
                        onClick={() => setPage(item)}
                        className={`pageBtn ${
                          page === item ? styles.activePage : ""
                        }`}
                      >
                        {item}
                      </button>

                    )
                  ))}

                <button
                  disabled={page === totalPages}
                  onClick={() => setPage(page + 1)}
                  className={styles.pageBtn}
                >
                  ›
                </button>

              </div>

            </div>

          </div>
        </>
      )}

      <Outlet />

    </div>
  );
}