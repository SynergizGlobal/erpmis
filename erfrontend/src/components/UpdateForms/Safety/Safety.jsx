import React, { useState, useMemo } from "react";
import { Outlet, useNavigate, useLocation } from "react-router-dom";
import Select from "react-select";
import styles from './Safety.module.css';

import { CirclePlus } from "lucide-react";
import { LuCloudDownload } from "react-icons/lu";
import { MdEditNote } from "react-icons/md";

export default function Safety() {

  const navigate = useNavigate();
    const location = useLocation();
  
    const isSafetyForm =
      location.pathname.includes("safetyform");

      const [filters, setFilters] = useState({
          work: [],
          contract: [],
          hod: [],
          department: [],
          category: [],
          status: [],
        });
      
        const filterOptions = {
          work: [
            { value: "Virar Dahanu", label: "Virar Dahanu" },
            { value: "Airoli Kalwa", label: "Airoli Kalwa" },
          ],
      
          contract: [
            { value: "P04W01EN12 - 103 (Imp Bridges 92, 93, Formations works - Ch. 9000 to 16000)", label: "P04W01EN12 - 103 (Imp Bridges 92, 93, Formations works - Ch. 9000 to 16000)" },
            { value: "P04W03EN01 - 150 - Dighe Station", label: "P04W03EN01 - 150 - Dighe Station" },
          ],
      
          hod: [
            { value: "HOD A", label: "HOD A" },
            { value: "HOD B", label: "HOD B" },
          ],
      
          department: [
            { value: "Department 1", label: "Department 1" },
            { value: "Department 2", label: "Department 2" },
          ],
      
          category: [
            { value: "Observation", label: "Observation" },
            { value: "Category 2", label: "Category 2" },
          ],
      
          status: [
            { value: "Open", label: "Open" },
            { value: "Close", label: "Close" },
          ],
        };

        const [safetyData] = useState([
            {
              id: "AK-EN01-0001",
              contract: "P04W03EN01 - 150 - Dighe Station",
              shortDescription: "Damage but no Injury",
              location: "Chainage 660 West Side",
              personResponsibleInMrvc: "-",
              Department: "Engineering",
              category: "Near Misses",
              status: "Open",
              lastUpdate: "12-05-2026",
            },
        
            {
              id: "VD-EN12-0002",
              contract: "P04W01EN12 - 103 (Imp Bridges 92, 93, Formations works - Ch. 9000 to 16000)",
              shortDescription: "observations",
              location: "IMP 92",
              personResponsibleInMrvc: "-",
              Department: "Engineering",
              category: "Observation",
              status: "Open",
              lastUpdate: "12-05-2026",
            },
          ]);

  // ---------------- SEARCH ----------------
  
    const [search, setSearch] = useState("");
  
    // ---------------- PAGINATION ----------------
  
    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(10);
  
    // ---------------- FILTER HANDLER ----------------
  
    const handleFilterChange = (key, value) => {
      setFilters((prev) => ({
        ...prev,
        [key]: value,
      }));
    };

    const filteredData = useMemo(() => {

      return safetyData.filter((row) => {

        const searchText = (search || "").toLowerCase();

        const matchesSearch =
          (row?.id || "")
            .toLowerCase()
            .includes(searchText) ||

          (row?.contract || "")
            .toLowerCase()
            .includes(searchText) ||

          (row?.shortDescription || "")
            .toLowerCase()
            .includes(searchText) ||

          (row?.location || "")
            .toLowerCase()
            .includes(searchText) ||

          (row?.personResponsibleInMrvc || "")
            .toLowerCase()
            .includes(searchText) ||

          (row?.Department || "")
            .toLowerCase()
            .includes(searchText) ||

          (row?.category || "")
            .toLowerCase()
            .includes(searchText) ||

          (row?.status || "")
            .toLowerCase()
            .includes(searchText);

        return matchesSearch;

      });

    }, [safetyData, search]);
    
      // ---------------- PAGINATION DATA ----------------
    
      const totalRecords = filteredData.length;
      const totalPages = Math.ceil(totalRecords / perPage);
    
      const paginatedData = filteredData.slice(
        (page - 1) * perPage,
        page * perPage
      );

      // ---------------- BUTTONS ----------------

  const handleAdd = () => {
    navigate("safetyform");
  };

  const handleEdit = (row) => {
    navigate("safetyform", {
      state: row,
    });
  };

  const clearFilters = () => {
    setFilters({
      work: [],
      contract: [],
      hod: [],
      department: [],
      category: [],
      status: [],
    });

    setSearch("");
  };

  return (
    <div className={styles.container}>

      {!isSafetyForm && (
        <>
          {/* PAGE HEADER */}

          <div className="pageHeading">
            <h2>Incident</h2>

            <div className="rightBtns">

              <button
                className="btn btn-primary"
                onClick={handleAdd}
              >
                <CirclePlus size={16} />
                Add
              </button>

              <button className="btn btn-primary">
                <LuCloudDownload size={16} />
                Export
              </button>

            </div>
          </div>

          {/* FILTERS */}

          <div className={styles.filterRow}>

            {Object.keys(filters).map((key) => {

              const labelMap = {
                work: "Work",
                contract: "Contract",
                hod: "HOD",
                department: "Department",
                category: "Category",
                status: "Status",
              };

              return (
                <div
                  key={key}
                  className="filterOptions"
                  style={{ minWidth: 180 }}
                >

                  <Select
                    isMulti
                    options={filterOptions[key]}
                    classNamePrefix="react-select"
                    value={filterOptions[key].filter((opt) =>
                      filters[key]?.includes(opt.value)
                    )}
                    onChange={(opts) =>
                      handleFilterChange(
                        key,
                        opts ? opts.map((o) => o.value) : []
                      )
                    }
                    placeholder={`Select ${labelMap[key]}`}
                    isSearchable
                  />

                </div>
              );
            })}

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

                    <th>ID</th>
                    <th>Contract</th>
                    <th>Short Description</th>
                    <th>Location</th>
                    <th>Person Responsible in MRVC</th>
                    <th>Department</th>
                    <th>Category</th>
                    <th>Status</th>
                    <th>Last Update</th>
                    <th>View/Edit</th>
                  </tr>
                </thead>

                <tbody>

                  {paginatedData.length > 0 ? (

                    paginatedData.map((row, index) => (

                      <tr key={index}>

                        <td>{row.id}</td>
                        <td>{row.contract}</td>
                        <td>{row.shortDescription}</td>
                        <td>{row.location}</td>
                        <td>{row.personResponsibleInMrvc}</td>
                        <td>{row.department}</td>
                        <td>{row.category}</td>

                        <td>
                          <span
                            className={
                              row.status === "Completed"
                                ? styles.completed
                                : styles.pending
                            }
                          >
                            {row.status}
                          </span>
                        </td>

                        
                        <td>{row.lastUpdate}</td>

                        <td>
                          <button
                            className="btn btn-sm btn-outline-primary"
                            onClick={() => handleEdit(row)}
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