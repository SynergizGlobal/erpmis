// InspectionMaterialMaster.jsx

import React, { useState } from "react";
import { Outlet } from "react-router-dom";
import styles from "./InspectionMaterialMaster.module.css";

import {
  FaEdit,
  FaTimes,
  FaTrash,
  FaPlusCircle,
  FaSearch,
  FaChevronLeft,
  FaChevronRight,
} from "react-icons/fa";

export default function InspectionMaterialMaster() {
  const [materials, setMaterials] = useState([
    {
      materialCode: "SS-01",
      materialName: "Sub Soil",
      uom: "CuM",
      documents: 3,
      expanded: false,
      documentList: [
        {
          id: "01",
          document: "Material Receipt",
          mandatory: true,
          checklist: true,
        },
        {
          id: "02",
          document: "Images",
          mandatory: false,
          checklist: false,
        },
        {
          id: "03",
          document: "Delivery Receipt",
          mandatory: true,
          checklist: true,
        },
      ],
    },
    {
      materialCode: "MS-02",
      materialName: "Sand",
      uom: "Cum",
      documents: 2,
      expanded: false,
      documentList: [
        {
          id: "01",
          document: "Material Receipt",
          mandatory: true,
          checklist: true,
        },
        {
          id: "02",
          document: "Test Certificate",
          mandatory: true,
          checklist: true,
        },
      ],
    },
    {
      materialCode: "CC-03",
      materialName: "Cement Concrete",
      uom: "Cum",
      documents: 2,
      expanded: false,
      documentList: [
        {
          id: "01",
          document: "Delivery Receipt",
          mandatory: true,
          checklist: true,
        },
        {
          id: "02",
          document: "Cube Test Report",
          mandatory: true,
          checklist: true,
        },
      ],
    },
  ]);

  const [showEditPopup, setShowEditPopup] = useState(false);

  const [showAddPopup, setShowAddPopup] = useState(false);

  const [search, setSearch] = useState("");

  const [currentPage, setCurrentPage] = useState(1);

  const [itemsPerPage] = useState(5);

  const [newMaterial, setNewMaterial] = useState({
    materialCode: "",
    materialName: "",
    uom: "",
    documentList: [],
  });

  const [editMaterial, setEditMaterial] = useState({
    materialCode: "",
    materialName: "",
    uom: "",
    documentList: [],
  });

  /* =========================================================
     EXPAND / COLLAPSE MATERIAL ROW
  ========================================================= */

  const handleRowClick = (index) => {
    setMaterials((prev) =>
      prev.map((item, i) =>
        i === index
          ? {
              ...item,
              expanded: !item.expanded,
            }
          : {
              ...item,
              expanded: false,
            }
      )
    );
  };

  /* =========================================================
     EDIT POPUP
  ========================================================= */

  const handleEdit = (e, material) => {
    e.stopPropagation();

    setEditMaterial({
      materialCode: material.materialCode,
      materialName: material.materialName,
      uom: material.uom,
      documentList: material.documentList.map((doc) => ({
        ...doc,
      })),
    });

    setShowEditPopup(true);
  };

  const handleDelete = (e, material) => {
  e.stopPropagation();

  const confirmed = window.confirm(
    `Are you sure you want to delete ${material.materialName}?`
  );

  if (!confirmed) return;

  setMaterials((prev) =>
    prev.filter(
      (item) =>
        item.materialCode !== material.materialCode
    )
  );

  setCurrentPage(1);
};

  /* =========================================================
     EDIT MAIN MATERIAL FIELD
  ========================================================= */

  const handleMaterialChange = (e) => {
    const { name, value } = e.target;

    setEditMaterial((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  /* =========================================================
     EDIT DOCUMENT FIELD
  ========================================================= */

  const handleDocumentChange = (index, field, value) => {
    setEditMaterial((prev) => ({
      ...prev,
      documentList: prev.documentList.map((doc, i) =>
        i === index
          ? {
              ...doc,
              [field]: value,
            }
          : doc
      ),
    }));
  };

  /* =========================================================
     ADD DOCUMENT INSIDE EDIT POPUP
  ========================================================= */

  const handleAddDocument = () => {
    const nextId = String(
      editMaterial.documentList.length + 1
    ).padStart(2, "0");

    setEditMaterial((prev) => ({
      ...prev,
      documentList: [
        ...prev.documentList,
        {
          id: nextId,
          document: "",
          mandatory: false,
          checklist: false,
        },
      ],
    }));
  };

  /* =========================================================
     REMOVE DOCUMENT
  ========================================================= */

  const handleRemoveDocument = (index) => {
    setEditMaterial((prev) => ({
      ...prev,
      documentList: prev.documentList
        .filter((_, i) => i !== index)
        .map((doc, i) => ({
          ...doc,
          id: String(i + 1).padStart(2, "0"),
        })),
    }));
  };

  /* =========================================================
     SAVE MATERIAL
  ========================================================= */

  const handleSaveMaterial = () => {
    setMaterials((prev) =>
      prev.map((material) =>
        material.materialCode === editMaterial.materialCode
          ? {
              ...material,
              materialName: editMaterial.materialName,
              uom: editMaterial.uom,
              documents: editMaterial.documentList.length,
              documentList: editMaterial.documentList,
            }
          : material
      )
    );

    setShowEditPopup(false);
  };

  /* =========================================================
     CLOSE POPUP
  ========================================================= */

  const handleClosePopup = () => {
    setShowEditPopup(false);
  };

  /* =========================================================
    GENERATE MATERIAL CODE
  ========================================================= */

  const generateMaterialCode = () => {
    const nextNumber = materials.length + 1;

    return `MAT-${String(nextNumber).padStart(2, "0")}`;
  };


  /* =========================================================
    OPEN ADD POPUP
  ========================================================= */

  const handleOpenAdd = () => {
    setNewMaterial({
      materialCode: generateMaterialCode(),
      materialName: "",
      uom: "",
      documentList: [],
    });

    setShowAddPopup(true);
  };


  /* =========================================================
    CLOSE ADD POPUP
  ========================================================= */

  const handleCloseAdd = () => {
    setShowAddPopup(false);
  };


  /* =========================================================
    ADD MATERIAL FIELD CHANGE
  ========================================================= */

  const handleNewMaterialChange = (e) => {
    const { name, value } = e.target;

    setNewMaterial((prev) => ({
      ...prev,
      [name]: value,
    }));
  };


  /* =========================================================
    ADD DOCUMENT TO NEW MATERIAL
  ========================================================= */

  const handleAddNewDocument = () => {
    const nextId = String(
      newMaterial.documentList.length + 1
    ).padStart(2, "0");

    setNewMaterial((prev) => ({
      ...prev,
      documentList: [
        ...prev.documentList,
        {
          id: nextId,
          document: "",
          mandatory: false,
          checklist: false,
        },
      ],
    }));
  };


  /* =========================================================
    CHANGE NEW DOCUMENT
  ========================================================= */

  const handleNewDocumentChange = (
    index,
    field,
    value
  ) => {
    setNewMaterial((prev) => ({
      ...prev,
      documentList: prev.documentList.map((doc, i) =>
        i === index
          ? {
              ...doc,
              [field]: value,
            }
          : doc
      ),
    }));
  };


  /* =========================================================
    REMOVE NEW DOCUMENT
  ========================================================= */

  const handleRemoveNewDocument = (index) => {
    setNewMaterial((prev) => ({
      ...prev,
      documentList: prev.documentList
        .filter((_, i) => i !== index)
        .map((doc, i) => ({
          ...doc,
          id: String(i + 1).padStart(2, "0"),
        })),
    }));
  };


  /* =========================================================
    SAVE NEW MATERIAL
  ========================================================= */

  const handleSaveNewMaterial = () => {
    if (!newMaterial.materialName.trim()) {
      alert("Please enter Material Name");
      return;
    }

    if (!newMaterial.uom.trim()) {
      alert("Please enter Unit of Measurement");
      return;
    }

    const newRecord = {
      materialCode: newMaterial.materialCode,
      materialName: newMaterial.materialName,
      uom: newMaterial.uom,
      documents: newMaterial.documentList.length,
      expanded: false,
      documentList: newMaterial.documentList,
    };

    setMaterials((prev) => [
      ...prev,
      newRecord,
    ]);

    setShowAddPopup(false);

    setNewMaterial({
      materialCode: "",
      materialName: "",
      uom: "",
      documentList: [],
    });

    setCurrentPage(
      Math.ceil((materials.length + 1) / itemsPerPage)
    );
  };

  /* =========================================================
    SEARCH
  ========================================================= */

  const filteredMaterials = materials.filter((material) => {
    const searchText = search.toLowerCase();

    return (
      material.materialCode
        .toLowerCase()
        .includes(searchText) ||
      material.materialName
        .toLowerCase()
        .includes(searchText) ||
      material.uom
        .toLowerCase()
        .includes(searchText)
    );
  });


  /* =========================================================
    PAGINATION
  ========================================================= */

  const totalPages = Math.ceil(
    filteredMaterials.length / itemsPerPage
  );

  const safeCurrentPage =
    currentPage > totalPages && totalPages > 0
      ? totalPages
      : currentPage;

  const startIndex =
    (safeCurrentPage - 1) * itemsPerPage;

  const paginatedMaterials =
    filteredMaterials.slice(
      startIndex,
      startIndex + itemsPerPage
    );


  /* =========================================================
    SEARCH CHANGE
  ========================================================= */

  const handleSearchChange = (e) => {
    setSearch(e.target.value);
    setCurrentPage(1);
  };


  /* =========================================================
    PAGE CHANGE
  ========================================================= */

  const goToPage = (page) => {
    if (page < 1 || page > totalPages) return;

    setCurrentPage(page);
  };

  return (
    <div className={styles.container}>
      <div className="card">

      {/* =====================================================
          PAGE HEADER
      ===================================================== */}

      <div className="formHeading">
          <h2 className="center-align">Inspection Material Master</h2>
      </div>

      {/* =====================================================
          MAIN CONTENT
      ===================================================== */}

      <div className="innerPage">

        {/* ================= TOP ACTIONS ================= */}

        <div className={styles.topActions}>

          <button
            type="button"
            className="btn btn-primary"
            onClick={handleOpenAdd}
          >
            <FaPlusCircle />
            <span>Add Inspection Material</span>
          </button>

        </div>


        {/* ================= SEARCH ================= */}

        <div className={styles.searchBox}>

          <input
            type="text"
            placeholder="Search inspection materials..."
            value={search}
            onChange={handleSearchChange}
          />

          {search && (
            <FaTimes
              className={styles.clearSearch}
              onClick={() => {
                setSearch("");
                setCurrentPage(1);
              }}
            />
          )}

        </div>


        {/* ================= TABLE ================= */}

        <div className={styles.tableWrapper}>

          <table className={styles.materialTable}>

            <thead>

              <tr>

                <th>
                  Material Code
                </th>

                <th>
                  Material Name
                </th>

                <th>
                  Unit of Measurement
                </th>

                <th>
                  Documents
                </th>

                <th>
                  Actions
                </th>

              </tr>

            </thead>

            <tbody>

              {paginatedMaterials.length > 0 ? (

                paginatedMaterials.map(
                  (material, pageIndex) => {

                    const actualIndex =
                      startIndex + pageIndex;

                    return (
                      <React.Fragment
                        key={material.materialCode}
                      >

                        {/* ================= MAIN ROW ================= */}

                        <tr
                          className={`${styles.materialRow} ${
                            material.expanded
                              ? styles.expandedRow
                              : ""
                          }`}
                          onClick={() =>
                            handleRowClick(actualIndex)
                          }
                        >

                          <td>
                            {material.materialCode}
                          </td>

                          <td>
                            {material.materialName}
                          </td>

                          <td>
                            {material.uom}
                          </td>

                          <td>
                            {material.documents}
                          </td>

                          <td
                            onClick={(e) =>
                              e.stopPropagation()
                            }
                          >
                            <div className={styles.actionButtons}>

                              <button
                                type="button"
                                className={styles.editBtn}
                                onClick={(e) =>
                                  handleEdit(e, material)
                                }
                                title="Edit"
                              >
                                <FaEdit />
                              </button>

                              <button
                                type="button"
                                className={styles.deleteBtn}
                                onClick={(e) =>
                                  handleDelete(e, material)
                                }
                                title="Delete"
                              >
                                <FaTrash />
                              </button>

                            </div>
                          </td>

                        </tr>


                        {/* ================= EXPANDED DOCUMENT TABLE ================= */}

                        {material.expanded && (

                          <tr
                            className={
                              styles.subRowContainer
                            }
                          >

                            <td
                              colSpan="5"
                              className={
                                styles.subRowCell
                              }
                            >

                              <div
                                className={
                                  styles.subTableWrapper
                                }
                              >

                                <table
                                  className={
                                    styles.documentTable
                                  }
                                >

                                  <thead>

                                    <tr>

                                      <th>
                                        Document ID
                                      </th>

                                      <th>
                                        Document
                                      </th>

                                      <th>
                                        Mandatory
                                      </th>

                                      <th>
                                        Checklist
                                      </th>

                                    </tr>

                                  </thead>

                                  <tbody>

                                    {material.documentList
                                      .map(
                                        (document) => (

                                          <tr
                                            key={
                                              document.id
                                            }
                                          >

                                            <td>
                                              {
                                                document.id
                                              }
                                            </td>

                                            <td>
                                              {
                                                document.document
                                              }
                                            </td>

                                            <td>
                                              {
                                                document.mandatory
                                                  ? "Yes"
                                                  : "No"
                                              }
                                            </td>

                                            <td>
                                              {
                                                document.checklist
                                                  ? "Yes"
                                                  : "No"
                                              }
                                            </td>

                                          </tr>

                                        )
                                      )}

                                  </tbody>

                                </table>

                              </div>

                            </td>

                          </tr>

                        )}

                      </React.Fragment>
                    );
                  }
                )

              ) : (

                <tr>

                  <td
                    colSpan="5"
                    className={styles.noRecords}
                  >
                    No records found
                  </td>

                </tr>

              )}

            </tbody>

          </table>

        </div>


        {/* ================= RECORD COUNT ================= */}

        <div className={styles.tableFooter}>

          <div className={styles.recordCount}>

            Showing{" "}
            {filteredMaterials.length === 0
              ? 0
              : startIndex + 1}
            {" "}to{" "}
            {Math.min(
              startIndex + itemsPerPage,
              filteredMaterials.length
            )}
            {" "}of{" "}
            {filteredMaterials.length}
            {" "}records

          </div>


          {/* ================= PAGINATION ================= */}

          {totalPages > 1 && (

            <div className={styles.pagination}>

              <button
                type="button"
                disabled={safeCurrentPage === 1}
                onClick={() =>
                  goToPage(safeCurrentPage - 1)
                }
              >
                <FaChevronLeft />
              </button>


              {Array.from(
                { length: totalPages },
                (_, index) => index + 1
              ).map((page) => (

                <button
                  type="button"
                  key={page}
                  className={
                    safeCurrentPage === page
                      ? styles.activePage
                      : ""
                  }
                  onClick={() =>
                    goToPage(page)
                  }
                >
                  {page}
                </button>

              ))}


              <button
                type="button"
                disabled={
                  safeCurrentPage === totalPages
                }
                onClick={() =>
                  goToPage(safeCurrentPage + 1)
                }
              >
                <FaChevronRight />
              </button>

            </div>

          )}

        </div>

      </div>
    </div>

      {/* =====================================================
          ADD MATERIAL POPUP
      ===================================================== */}

      {showAddPopup && (

        <div
          className={styles.modalOverlay}
          onClick={handleCloseAdd}
        >

          <div
            className={styles.editModal}
            onClick={(e) =>
              e.stopPropagation()
            }
          >

            {/* ================= HEADER ================= */}

            <div className={styles.modalHeader}>

              <h3>
                Add Inspection Material
              </h3>

              <button
                type="button"
                className={styles.closeBtn}
                onClick={handleCloseAdd}
              >
                ×
              </button>

            </div>


            {/* ================= MATERIAL FIELDS ================= */}

            <div className={styles.materialFields}>

              {/* MATERIAL CODE */}

              <div className={styles.fieldGroup}>

                <label>
                  Material Code
                </label>

                <input
                  type="text"
                  value={newMaterial.materialCode}
                  disabled
                />

              </div>


              {/* MATERIAL NAME */}

              <div className={styles.fieldGroup}>

                <label>
                  Material Name
                </label>

                <input
                  type="text"
                  name="materialName"
                  value={newMaterial.materialName}
                  onChange={handleNewMaterialChange}
                  placeholder="Enter material name"
                />

              </div>


              {/* UOM */}

              <div className={styles.fieldGroup}>

                <label>
                  Unit of Measurement
                </label>

                <input
                  type="text"
                  name="uom"
                  value={newMaterial.uom}
                  onChange={handleNewMaterialChange}
                  placeholder="Enter UOM"
                />

              </div>

            </div>


            {/* ================= DOCUMENTS ================= */}

            <div className={styles.popupTableSection}>

              <div className={styles.popupTableHeader}>

                <h4>
                  Documents
                </h4>

                <button
                  type="button"
                  className={styles.addDocumentBtn}
                  onClick={handleAddNewDocument}
                >
                  + Add Document
                </button>

              </div>


              <div
                className={styles.popupTableWrapper}
              >

                <table
                  className={styles.popupDocumentTable}
                >

                  <thead>

                    <tr>

                      <th>
                        Document ID
                      </th>

                      <th>
                        Document
                      </th>

                      <th>
                        Mandatory
                      </th>

                      <th>
                        Checklist
                      </th>

                      <th>
                        Action
                      </th>

                    </tr>

                  </thead>

                  <tbody>

                    {newMaterial.documentList.length > 0 ? (

                      newMaterial.documentList.map(
                        (document, index) => (

                          <tr key={index}>

                            <td>
                              {document.id}
                            </td>

                            <td>

                              <input
                                type="text"
                                value={
                                  document.document
                                }
                                onChange={(e) =>
                                  handleNewDocumentChange(
                                    index,
                                    "document",
                                    e.target.value
                                  )
                                }
                                placeholder="Document name"
                              />

                            </td>

                            <td>

                              <label
                                className={
                                  styles.checkboxWrapper
                                }
                              >

                                <input
                                  type="checkbox"
                                  checked={
                                    document.mandatory
                                  }
                                  onChange={(e) =>
                                    handleNewDocumentChange(
                                      index,
                                      "mandatory",
                                      e.target.checked
                                    )
                                  }
                                />

                                <span>
                                  Mandatory
                                </span>

                              </label>

                            </td>

                            <td>

                              <label
                                className={
                                  styles.checkboxWrapper
                                }
                              >

                                <input
                                  type="checkbox"
                                  checked={
                                    document.checklist
                                  }
                                  onChange={(e) =>
                                    handleNewDocumentChange(
                                      index,
                                      "checklist",
                                      e.target.checked
                                    )
                                  }
                                />

                                <span>
                                  Checklist
                                </span>

                              </label>

                            </td>

                            <td>

                              <button
                                type="button"
                                className={
                                  styles.removeBtn
                                }
                                onClick={() =>
                                  handleRemoveNewDocument(
                                    index
                                  )
                                }
                              >
                                Remove
                              </button>

                            </td>

                          </tr>

                        )
                      )

                    ) : (

                      <tr>

                        <td
                          colSpan="5"
                          className={
                            styles.emptyDocumentMessage
                          }
                        >
                          Click "+ Add Document" to add
                          documents.
                        </td>

                      </tr>

                    )}

                  </tbody>

                </table>

              </div>

            </div>


            {/* ================= ACTIONS ================= */}

            <div className={styles.modalActions}>

              <button
                type="button"
                className={styles.modalCancelBtn}
                onClick={handleCloseAdd}
              >
                Cancel
              </button>

              <button
                type="button"
                className={styles.modalSaveBtn}
                onClick={handleSaveNewMaterial}
              >
                Add
              </button>

            </div>

          </div>

        </div>

      )}

      {/* =====================================================
          EDIT POPUP
      ===================================================== */}

      {showEditPopup && (

        <div
          className={styles.modalOverlay}
          onClick={handleClosePopup}
        >

          <div
            className={styles.editModal}
            onClick={(e) =>
              e.stopPropagation()
            }
          >

            {/* ================= MODAL HEADER ================= */}

            <div className={styles.modalHeader}>

              <h3>
                Edit Inspection Material
              </h3>

              <button
                type="button"
                className={styles.closeBtn}
                onClick={handleClosePopup}
              >
                ×
              </button>

            </div>

            {/* ================= MAIN FIELDS ================= */}

            <div className={styles.materialFields}>

              <div className={styles.fieldGroup}>

                <label>
                  Material Code
                </label>

                <input
                  type="text"
                  name="materialCode"
                  value={editMaterial.materialCode}
                  onChange={handleMaterialChange}
                  disabled
                />

              </div>

              <div className={styles.fieldGroup}>

                <label>
                  Material Name
                </label>

                <input
                  type="text"
                  name="materialName"
                  value={editMaterial.materialName}
                  onChange={handleMaterialChange}
                />

              </div>

              <div className={styles.fieldGroup}>

                <label>
                  UOM
                </label>

                <input
                  type="text"
                  name="uom"
                  value={editMaterial.uom}
                  onChange={handleMaterialChange}
                />

              </div>

            </div>

            {/* ================= DOCUMENT TABLE ================= */}

            <div className={styles.popupTableSection}>

              <div className={styles.popupTableHeader}>

                <h4>
                  Documents
                </h4>

                <button
                  type="button"
                  className={styles.addDocumentBtn}
                  onClick={handleAddDocument}
                >
                  + Add Document
                </button>

              </div>

              <div
                className={styles.popupTableWrapper}
              >

                <table
                  className={styles.popupDocumentTable}
                >

                  <thead>
                    <tr>

                      <th>
                        Document ID
                      </th>

                      <th>
                        Document
                      </th>

                      <th>
                        Mandatory
                      </th>

                      <th>
                        Checklist
                      </th>

                      <th>
                        Action
                      </th>

                    </tr>
                  </thead>

                  <tbody>

                    {editMaterial.documentList.map(
                      (document, index) => (

                        <tr key={index}>

                          <td>
                            {document.id}
                          </td>

                          <td>

                            <input
                              type="text"
                              value={document.document}
                              onChange={(e) =>
                                handleDocumentChange(
                                  index,
                                  "document",
                                  e.target.value
                                )
                              }
                              placeholder="Document name"
                            />

                          </td>

                          <td>

                            <label
                              className={
                                styles.checkboxWrapper
                              }
                            >

                              <input
                                type="checkbox"
                                checked={
                                  document.mandatory
                                }
                                onChange={(e) =>
                                  handleDocumentChange(
                                    index,
                                    "mandatory",
                                    e.target.checked
                                  )
                                }
                              />

                              <span>
                                Mandatory
                              </span>

                            </label>

                          </td>

                          <td>

                            <label
                              className={
                                styles.checkboxWrapper
                              }
                            >

                              <input
                                type="checkbox"
                                checked={
                                  document.checklist
                                }
                                onChange={(e) =>
                                  handleDocumentChange(
                                    index,
                                    "checklist",
                                    e.target.checked
                                  )
                                }
                              />

                              <span>
                                Checklist
                              </span>

                            </label>

                          </td>

                          <td>

                            <button
                              type="button"
                              className={
                                styles.removeBtn
                              }
                              onClick={() =>
                                handleRemoveDocument(
                                  index
                                )
                              }
                            >
                              Remove
                            </button>

                          </td>

                        </tr>

                      )
                    )}

                  </tbody>

                </table>

              </div>

            </div>

            {/* ================= MODAL ACTIONS ================= */}

            <div className={styles.modalActions}>

              <button
                type="button"
                className={styles.modalCancelBtn}
                onClick={handleClosePopup}
              >
                Cancel
              </button>

              <button
                type="button"
                className={styles.modalSaveBtn}
                onClick={handleSaveMaterial}
              >
                Save
              </button>

            </div>

          </div>

        </div>

      )}

      <Outlet />

    </div>
  );
}