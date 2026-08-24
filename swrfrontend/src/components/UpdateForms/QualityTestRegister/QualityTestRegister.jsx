import React, { useMemo, useState } from "react";
import { FaEdit, FaSearch, FaFilter } from "react-icons/fa";
import { CirclePlus } from "lucide-react";
import styles from "./QualityTestRegister.module.css";
import { useNavigate, Outlet, useLocation } from "react-router-dom";

/* =========================================================
   INITIAL FRONTEND DATA
========================================================= */

const initialReceipts = [
  {
    obligationId: "MR-2026-0001",
    project: "Doubling Hospet–Hubballi",
    section: "Hospet–Hubballi",
    contract: "SWR/HPL/HL/CI/01",
    material: "Borrow Soil",
    testName: "BOS-05082026-01",
    freqBasis: "650.000",
    generatedFrom: "Cum",
    obligationBasis: "07/08/2026",
    triggers: "INV-784512",
    requiredByDate: "07/08/2026",
    engineerStatus: "Pending",
    contractorStatus: "Pending"
  },
  {
    obligationId: "MR-2026-0002",
    project: "Doubling Hospet–Hubballi",
    section: "Hospet–Hubballi",
    contract: "SWR/HPL/HL/CI/02",
    material: "M-Sand",
    testName: "MS-05082026-01",
    freqBasis: "150.000",
    generatedFrom: "MT",
    obligationBasis: "07/08/2026",
    triggers: "INV-784513",
    requiredByDate: "Accepted",
    engineerStatus: "Returned",
    contractorStatus: "Not Started"
  },
  {
    obligationId: "MR-2026-0003",
    project: "Ballari–Chikjajur",
    section: "Ballari–Chikjajur",
    contract: "SWR/BLR/CKJ/01",
    material: "Cement",
    testName: "CEM-06082026-01",
    freqBasis: "300.000",
    generatedFrom: "Bag",
    obligationBasis: "06/08/2026",
    triggers: "INV-784310",
    requiredByDate: "Accepted",
    engineerStatus: "Not Started",
    contractorStatus: "Submitted"
  },
  {
    obligationId: "MR-2026-0004",
    project: "Ballari–Chikjajur",
    section: "Ballari–Chikjajur",
    contract: "SWR/BLR/CKJ/02",
    material: "Steel",
    testName: "STL-05082026-01",
    freqBasis: "6.500",
    generatedFrom: "MT",
    obligationBasis: "05/08/2026",
    triggers: "INV-784290",
    requiredByDate: "Rejected",
    engineerStatus: "NCR Raised",
    contractorStatus: "Submitted"
  },
  {
    obligationId: "MR-2026-0005",
    project: "Devangere–Harhar",
    section: "Dvg–Harhar",
    contract: "SWR/DVG/HRG/01",
    material: "ACC",
    testName: "POC-04082026-01",
    freqBasis: "45.000",
    generatedFrom: "Cum",
    obligationBasis: "04/08/2026",
    triggers: "INV-784100",
    requiredByDate: "Pending Review",
    engineerStatus: "Pending",
    contractorStatus: "Submitted"
  },
  {
    obligationId: "MR-2026-0006",
    project: "Devangere–Harhar",
    section: "Dvg–Harhar",
    contract: "SWR/DVG/HRG/01",
    material: "Sand",
    testName: "SND-04082026-02",
    freqBasis: "30.000",
    generatedFrom: "Cum",
    obligationBasis: "04/08/2026",
    triggers: "INV-784101",
    requiredByDate: "Pending Review",
    engineerStatus: "Pending",
    contractorStatus: "Submitted"
  },
  {
    obligationId: "MR-2026-0007",
    project: "Chindwara–Hosadurga",
    section: "Chd–Hosadurga",
    contract: "SWR/CHD/HCJ/01",
    material: "Bitumen",
    testName: "BIT-01082026-01",
    freqBasis: "5.000",
    generatedFrom: "MT",
    obligationBasis: "01/08/2026",
    triggers: "INV-781223",
    requiredByDate: "Accepted",
    engineerStatus: "Approved",
    contractorStatus: "Submitted"
  },
  {
    obligationId: "MR-2026-0008",
    project: "Chindwara–Hosadurga",
    section: "Chd–Hosadurga",
    contract: "SWR/CHD/HCJ/01",
    material: "GSB",
    testName: "GSB-02082026-01",
    freqBasis: "60.000",
    generatedFrom: "Cum",
    obligationBasis: "02/08/2026",
    triggers: "INV-780450",
    requiredByDate: "Pending Review",
    engineerStatus: "Pending",
    contractorStatus: "Submitted"
  },
  {
    obligationId: "MR-2026-0009",
    project: "Tumakuru–Kadur",
    section: "Trnk–Kadur",
    contract: "SWR/TMK/CKJ/01",
    material: "Concrete",
    testName: "RMC-02082026-01",
    freqBasis: "25.000",
    generatedFrom: "Cum",
    obligationBasis: "02/08/2026",
    triggers: "INV-780451",
    requiredByDate: "Accepted",
    engineerStatus: "Approved",
    contractorStatus: "Submitted"
  },
  {
    obligationId: "MR-2026-0010",
    project: "Tumakuru–Kadur",
    section: "Trnk–Kadur",
    contract: "SWR/TMK/CKJ/01",
    material: "Fly Ash",
    testName: "FA-01082026-01",
    freqBasis: "15.000",
    generatedFrom: "MT",
    obligationBasis: "01/08/2026",
    triggers: "INV-779900",
    requiredByDate: "Pending Review",
    engineerStatus: "Pending",
    contractorStatus: "Submitted"
  }
];

/* =========================================================
   EMPTY FORM
========================================================= */

const emptyForm = {
  obligationId: "",
  project: "",
  section: "",
  contract: "",
  material: "",
  testName: "",
  freqBasis: "",
  generatedFrom: "",
  obligationBasis: "",
  triggers: "",
  requiredByDate: "Pending Review",
  engineerStatus: "Pending",
  contractorStatus: ""
};

/* =========================================================
   COMPONENT
========================================================= */

export default function QualityTestRegister() {
  const navigate = useNavigate();
  const location = useLocation();

  /* =======================================================
       DATA
    ======================================================= */

  const [receipts, setReceipts] = useState(initialReceipts);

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
       ADD POPUP
    ======================================================= */

  const [showAddPopup, setShowAddPopup] = useState(false);

  const [newReceipt, setNewReceipt] = useState(emptyForm);

  /* =======================================================
       EDIT POPUP
    ======================================================= */

  const [showEditPopup, setShowEditPopup] = useState(false);

  const [editReceipt, setEditReceipt] = useState(emptyForm);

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
       RECEIPT ID GENERATOR
    ======================================================= */

  const generateReceiptId = () => {
    const currentYear = new Date().getFullYear();

    if (receipts.length === 0) {
      return `MR-${currentYear}-0001`;
    }

    const numbers = receipts.map((item) => {
      const parts = item.obligationId.split("-");

      return Number(parts[parts.length - 1]) || 0;
    });

    const maxNumber = Math.max(...numbers);

    return `MR-${currentYear}-${String(maxNumber + 1).padStart(4, "0")}`;
  };

  /* =======================================================
       FILTER + SEARCH
    ======================================================= */

  const filteredReceipts = useMemo(() => {
    const searchText = search.toLowerCase().trim();

    return receipts.filter((item) => {
      const matchesProject = !projectFilter || item.project === projectFilter;

      const matchesSection = !sectionFilter || item.section === sectionFilter;

      const matchesContract =
        !contractFilter || item.contract === contractFilter;

      const matchesMaterial =
        !materialFilter || item.material === materialFilter;

      const matchesDate = !dateFilter || item.obligationBasis === dateFilter;

      const matchesSearch =
        !searchText ||
        Object.values(item).join(" ").toLowerCase().includes(searchText);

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
    search
  ]);

  /* =======================================================
       PAGINATION
    ======================================================= */

  const totalPages = Math.ceil(filteredReceipts.length / itemsPerPage);

  const safeCurrentPage =
    currentPage > totalPages && totalPages > 0 ? totalPages : currentPage;

  const startIndex = (safeCurrentPage - 1) * itemsPerPage;

  const paginatedReceipts = filteredReceipts.slice(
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
       OPEN ADD
    ======================================================= */

  const handleOpenAdd = () => {
    setNewReceipt({
      ...emptyForm,
      obligationId: generateReceiptId(),
      createdOn: new Date().toLocaleDateString("en-GB")
    });

    setShowAddPopup(true);
  };

  /* =======================================================
       ADD FIELD CHANGE
    ======================================================= */

  const handleNewChange = (e) => {
    const { name, value } = e.target;

    setNewReceipt((prev) => ({
      ...prev,
      [name]: value
    }));
  };

  /* =======================================================
       ADD RECEIPT
    ======================================================= */

  const handleAddReceipt = (e) => {
    e.preventDefault();

    if (!newReceipt.project) {
      alert("Please select Project.");
      return;
    }

    if (!newReceipt.section) {
      alert("Please select Section.");
      return;
    }

    if (!newReceipt.contract) {
      alert("Please select Contract.");
      return;
    }

    if (!newReceipt.material) {
      alert("Please select Material.");
      return;
    }

    if (!newReceipt.freqBasis) {
      alert("Please enter Quantity Received.");
      return;
    }

    const record = {
      ...newReceipt,
      obligationId: generateReceiptId(),
      createdOn: new Date().toLocaleDateString("en-GB")
    };

    setReceipts((prev) => [...prev, record]);

    setShowAddPopup(false);

    setNewReceipt(emptyForm);

    setCurrentPage(Math.ceil((receipts.length + 1) / itemsPerPage));
  };

  /* =======================================================
       EDIT
    ======================================================= */

  const handleEdit = (receipt) => {
    navigate(
      `materialreceiptsform/${encodeURIComponent(receipt.obligationId)}`,
      {
        state: {
          receipt
        }
      }
    );
  };

  const handleView = (receipt) => {
    navigate(
      `materialreceiptsview/${encodeURIComponent(receipt.obligationId)}`,
      {
        state: {
          receipt
        }
      }
    );
  };

  const handleDelete = (receipt) => {
    if (
      window.confirm(
        `Are you sure you want to delete record ${receipt.obligationId}?`
      )
    ) {
      // Handle delete logic here
      console.log("Delete record:", receipt.obligationId);
      alert(`Record ${receipt.obligationId} deleted successfully!`);
    }
  };

  /* =======================================================
       EDIT CHANGE
    ======================================================= */

  const handleEditChange = (e) => {
    const { name, value } = e.target;

    setEditReceipt((prev) => ({
      ...prev,
      [name]: value
    }));
  };

  /* =======================================================
       SAVE EDIT
    ======================================================= */

  const handleSaveEdit = (e) => {
    e.preventDefault();

    setReceipts((prev) =>
      prev.map((item) =>
        item.obligationId === editReceipt.obligationId
          ? {
              ...editReceipt
            }
          : item
      )
    );

    setShowEditPopup(false);
  };

  /* =======================================================
       PAGE CHANGE
    ======================================================= */

  const goToPage = (page) => {
    if (page < 1 || page > totalPages) {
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

  const handleAdd = () => {
    navigate("materialreceiptsform");
  };

  const isMaterialReceiptForm = location.pathname.includes(
    "/materialreceiptsform"
  );
  return (
    <div className={styles.container}>
      <div className="pageHeading">
        <h2>Quality Test Register</h2>

        <div className={styles.actionButtons}>
          <button className="btn btn-primary" onClick={handleAdd}>
            <CirclePlus size={16} /> Create Test Obligation
          </button>
        </div>
      </div>

      {!isMaterialReceiptForm && (
        <div className="innerPage">
          {/* FILTER AREA */}

          <div className="filterRow">
            {/* PROJECT */}

            <div className="filterOptions">
              <label>Project</label>
              <select
                value={projectFilter}
                onChange={handleFilterChange(setProjectFilter)}
              >
                <option value="">Select Project</option>

                {projectOptions.map((project) => (
                  <option key={project} value={project}>
                    {project}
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
              >
                <option value="">Select Section</option>

                {sectionOptions.map((section) => (
                  <option key={section} value={section}>
                    {section}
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
              >
                <option value="">Select Contract</option>

                {contractOptions.map((contract) => (
                  <option key={contract} value={contract}>
                    {contract}
                  </option>
                ))}
              </select>
            </div>

            {/* MATERIAL */}

            <div className="filterOptions">
              <label>Material /Test Type</label>

              <select
                value={materialFilter}
                onChange={handleFilterChange(setMaterialFilter)}
              >
                <option value="">Select Material</option>

                {materialOptions.map((material) => (
                  <option key={material} value={material}>
                    {material}
                  </option>
                ))}
              </select>
            </div>
            {/* TEST STATUS */}
            <div className="filterOptions">
              <label>Test Status</label>

              <select
                value={materialFilter}
                onChange={handleFilterChange(setMaterialFilter)}
              >
                <option value="">Select Material</option>

                {materialOptions.map((material) => (
                  <option key={material} value={material}>
                    {material}
                  </option>
                ))}
              </select>
            </div>

            {/* DATE */}

            <div className="filterOptions">
              <label>Date Range</label>
              <input
                type="date"
                value={
                  dateFilter
                    ? (() => {
                        const [day, month, year] = dateFilter.split("/");

                        return `${year}-${month}-${day}`;
                      })()
                    : ""
                }
                onChange={(e) => {
                  const value = e.target.value;

                  if (!value) {
                    setDateFilter("");

                    setCurrentPage(1);

                    return;
                  }

                  const [year, month, day] = value.split("-");

                  setDateFilter(`${day}/${month}/${year}`);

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
                  const newPerPage = Number(e.target.value);

                  setItemsPerPage(newPerPage);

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
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);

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
          >
            {" "}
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
                {paginatedReceipts.length > 0 ? (
                  paginatedReceipts.map((receipt) => (
                    <tr key={receipt.obligationId}>
                      <td>
                        <span className={styles.obligationId}>
                          {receipt.obligationId}
                        </span>
                      </td>
                      <td>{receipt.project}</td>
                      <td>{receipt.section}</td>
                      <td className={styles.contractCell}>
                        {receipt.contract}
                      </td>
                      <td className={styles.materialCell}>
                        {receipt.material}
                      </td>
                      <td className={styles.batchLotNoCell}>
                        {receipt.testName}
                      </td>
                      <td className={styles.qtyReceivedCell}>
                        {receipt.freqBasis}
                      </td>
                      <td className={styles.unitCell}>
                        {receipt.generatedFrom}
                      </td>
                      <td>{receipt.obligationBasis}</td>
                      <td>{receipt.triggers}</td>
                      <td>{receipt.requiredByDate}</td>
                      <td>
                        <span
                          className={`${styles.statusBadge} ${
                            receipt.contractorStatus === "Submitted"
                              ? styles.contractStatusSubmitted
                              : receipt.contractorStatus === "Not Started"
                                ? styles.contractStatusNotStarted
                                : receipt.contractorStatus === "Pending"
                                  ? styles.contractStatusPending
                                  : styles.contractStatusNotStarted
                          }`}
                        >
                          {receipt.contractorStatus}
                        </span>
                      </td>
                      <td>
                        <span
                          className={`${styles.statusBadge} ${
                            receipt.engineerStatus === "Approved"
                              ? styles.statusApproved
                              : receipt.engineerStatus === "Pending"
                                ? styles.statusPending
                                : receipt.engineerStatus === "Returned"
                                  ? styles.statusReturned
                                  : receipt.engineerStatus === "NCR Raised"
                                    ? styles.statusNCRRaised
                                    : styles.statusNotStarted
                          }`}
                        >
                          {receipt.engineerStatus}
                        </span>
                      </td>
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
            {/* RECORD COUNT */}
            <div className="entryCount">
              Showing {filteredReceipts.length === 0 ? 0 : startIndex + 1}
              {"–"}
              {Math.min(
                safeCurrentPage * itemsPerPage,
                filteredReceipts.length
              )}{" "}
              of {filteredReceipts.length} entries
            </div>
            {/* PAGINATION */}
            <div className="pagination">
              <>
                {/* PREVIOUS */}
                <button
                  type="button"
                  disabled={safeCurrentPage === 1}
                  onClick={() => {
                    setCurrentPage(safeCurrentPage - 1);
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

                    if (pageNumber <= 2 || pageNumber > totalPages - 2) {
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

                  .reduce((acc, pageNumber, index, arr) => {
                    if (index > 0 && pageNumber - arr[index - 1] > 1) {
                      acc.push("...");
                    }

                    acc.push(pageNumber);

                    return acc;
                  }, [])

                  .map((item, index) =>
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
                          setCurrentPage(item);

                          window.scrollTo({
                            top: 0,
                            behavior: "smooth"
                          });
                        }}
                        className={`pageBtn ${
                          item === safeCurrentPage ? styles.activePage : ""
                        }`}
                      >
                        {item}
                      </button>
                    )
                  )}

                {/* NEXT */}

                <button
                  type="button"
                  disabled={safeCurrentPage === totalPages}
                  onClick={() => {
                    setCurrentPage(safeCurrentPage + 1);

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
      <Outlet />
    </div>
  );
}
