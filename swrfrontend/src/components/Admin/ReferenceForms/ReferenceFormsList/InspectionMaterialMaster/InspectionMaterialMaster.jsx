// InspectionMaterialMaster.jsx

import React, { useState, useEffect } from "react";
import { Outlet } from "react-router-dom";
import styles from "./InspectionMaterialMaster.module.css";
import Swal from "sweetalert2";
import api from "../../../../../api/axiosInstance";

import {
  FaEdit,
  FaTimes,
  FaTrash,
  FaPlusCircle,
  FaSearch,
  FaChevronLeft,
  FaChevronRight,
} from "react-icons/fa";

const API_ENDPOINT = "/api/material-master";
const DOCUMENT_MASTER_ENDPOINT = "/api/document-master";

const UOM_OPTIONS = [
  "Bag",
  "Cu. m.",
  "Kg",
  "MT",
  "Nos.",
  "Quintal",
  "Sq. m.",
];

const EMPTY_VALIDATION_ERRORS = {
  materialCode: "",
  materialName: "",
  uom: "",
  documents: "",
  form: "",
};

/* =========================================================
   MAP: backend documentList -> frontend shape
========================================================= */

const mapDocumentsFromApi = (documentList = []) =>
  documentList.map((doc, index) => ({
    id: String(index + 1).padStart(2, "0"),
    documentId: doc.documentId,
    document: doc.documentName,
    mandatory: doc.mandatory,
    checklist: doc.checklist,
  }));

/* =========================================================
   MAP: frontend documentList -> backend shape
========================================================= */

const mapDocumentsToApi = (documentList = []) =>
  documentList
    .filter((doc) => doc.documentId) // skip rows with no selection
    .map((doc) => ({
      documentId: doc.documentId,
      mandatory: doc.mandatory,
      checklist: doc.checklist,
    }));

const mapMaterialFromApi = (material) => ({
  materialCode: material.materialCode,
  materialName: material.materialName,
  uom: material.uom,
  documents: material.documentList ? material.documentList.length : 0,
  expanded: false,
  documentList: mapDocumentsFromApi(material.documentList),
});

export default function InspectionMaterialMaster() {
  const [materials, setMaterials] = useState([]);

  const [loading, setLoading] = useState(true);

  const [documentMasterList, setDocumentMasterList] = useState([]);

  const [showEditPopup, setShowEditPopup] = useState(false);

  const [showAddPopup, setShowAddPopup] = useState(false);

  const [savingEdit, setSavingEdit] = useState(false);

  const [savingAdd, setSavingAdd] = useState(false);

  const [search, setSearch] = useState("");

  const [currentPage, setCurrentPage] = useState(1);

  const [itemsPerPage] = useState(5);

  const [validationErrors, setValidationErrors] = useState({
    ...EMPTY_VALIDATION_ERRORS,
  });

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
  
  const isDuplicateMaterialName = (name, excludeCode = null) => {
    const trimmed = name.trim().toLowerCase();
    return materials.some(
      (m) =>
        m.materialName.trim().toLowerCase() === trimmed &&
        m.materialCode !== excludeCode
    );
  };

  const isDuplicateMaterialCode = (code) => {
    const trimmed = code.trim().toLowerCase();
    return materials.some(
      (material) => material.materialCode.trim().toLowerCase() === trimmed
    );
  };

  const resetValidationErrors = () => {
    setValidationErrors({ ...EMPTY_VALIDATION_ERRORS });
  };

  const clearValidationError = (field) => {
    setValidationErrors((previous) => ({
      ...previous,
      [field]: "",
      form: "",
    }));
  };

  const validateMaterial = (
    material,
    { requireCode = false, excludeCode = null } = {}
  ) => {
    const errors = { ...EMPTY_VALIDATION_ERRORS };
    const materialCode = material.materialCode.trim();
    const materialName = material.materialName.trim();
    const uom = material.uom.trim();

    if (requireCode && !materialCode) {
      errors.materialCode = "Please enter Material Code.";
    } else if (requireCode && isDuplicateMaterialCode(materialCode)) {
      errors.materialCode = "A material with this code already exists.";
    }

    if (!materialName) {
      errors.materialName = "Please enter Material Name.";
    } else if (isDuplicateMaterialName(materialName, excludeCode)) {
      errors.materialName = "A material with this name already exists.";
    }

    if (!uom) {
      errors.uom = "Please select Unit of Measurement.";
    }

    return errors;
  };

  /* =========================================================
     FETCH MATERIALS (GET /api/material-master)
  ========================================================= */

  const fetchMaterials = async () => {
    setLoading(true);

    try {
      const response = await api.get(API_ENDPOINT);
      const result = response.data;

      if (!result.success) {
        throw new Error(result.message || "Failed to load materials.");
      }

      setMaterials(result.data.map(mapMaterialFromApi));
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Error",
        text:
          err.response?.data?.message ||
          err.message ||
          "Failed to load materials.",
      });
    } finally {
      setLoading(false);
    }
  };

  /* =========================================================
     FETCH DOCUMENTS MASTER LIST (GET /api/document-master)
  ========================================================= */

  const fetchDocumentMasterList = async () => {
    try {
      const response = await api.get(DOCUMENT_MASTER_ENDPOINT);
      const result = response.data;

      if (result.success) {
        setDocumentMasterList(result.data); // [{ documentId, documentName }, ...]
      }
    } catch (err) {
      // non-blocking — dropdown just stays empty if this fails
      console.error("Failed to load Documents Master list", err);
    }
  };

  useEffect(() => {
    fetchMaterials();
    fetchDocumentMasterList();
  }, []);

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

    resetValidationErrors();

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

  /* =========================================================
     DELETE (DELETE /api/material-master/{materialCode})
  ========================================================= */

  const handleDelete = async (e, material) => {
    e.stopPropagation();

    const confirmResult = await Swal.fire({
      icon: "warning",
      title: "Are you sure?",
      text: `Do you want to delete ${material.materialName}?`,
      showCancelButton: true,
      confirmButtonText: "Yes, delete it",
      cancelButtonText: "Cancel",
      confirmButtonColor: "#d33",
    });

    if (!confirmResult.isConfirmed) return;

    try {
      const response = await api.delete(
        `${API_ENDPOINT}/${material.materialCode}`
      );
      const result = response.data;

      if (!result.success) {
        throw new Error(result.message || "Failed to delete material.");
      }

      setMaterials((prev) =>
        prev.filter((item) => item.materialCode !== material.materialCode)
      );

      setCurrentPage(1);

      Swal.fire({
        icon: "success",
        title: "Deleted",
        text: "Material deleted successfully.",
        timer: 1500,
        showConfirmButton: false,
      });
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Error",
        text:
          err.response?.data?.message ||
          err.message ||
          "Failed to delete material.",
      });
    }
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

    clearValidationError(name);
  };

  /* =========================================================
     GET AVAILABLE (NOT-YET-ADDED) DOCUMENTS
  ========================================================= */

  const getAvailableDocuments = (currentList) => {
    const usedIds = currentList.map((d) => d.documentId).filter(Boolean);
    return documentMasterList.filter(
      (doc) => !usedIds.includes(doc.documentId)
    );
  };

  /* =========================================================
     GET OPTIONS FOR A SPECIFIC ROW'S DROPDOWN
     (keeps the row's own current selection visible + all unused ones)
  ========================================================= */

  const getDropdownOptions = (currentList, currentDocumentId) => {
    const available = getAvailableDocuments(currentList);

    const currentSelection = currentDocumentId
      ? documentMasterList.filter((d) => d.documentId === currentDocumentId)
      : [];

    return [...currentSelection, ...available].filter(
      (doc, i, arr) =>
        arr.findIndex((d) => d.documentId === doc.documentId) === i
    );
  };

  /* =========================================================
     EDIT DOCUMENT FIELD (EDIT POPUP)
  ========================================================= */

  const handleDocumentChange = (index, field, value) => {
    clearValidationError("form");

    setEditMaterial((prev) => ({
      ...prev,
      documentList: prev.documentList.map((doc, i) => {
        if (i !== index) return doc;

        if (field === "documentId") {
          const selected = documentMasterList.find(
            (d) => d.documentId === Number(value)
          );
          return {
            ...doc,
            documentId: selected ? selected.documentId : null,
            document: selected ? selected.documentName : "",
          };
        }

        if (field === "checklist" && value === false) {
          // Un-checking Checklist also clears Mandatory, since it no longer applies
          return { ...doc, checklist: false, mandatory: false };
        }

        return { ...doc, [field]: value };
      }),
    }));
  };

  /* =========================================================
     ADD DOCUMENT INSIDE EDIT POPUP
  ========================================================= */

  const handleAddDocument = () => {
    const available = getAvailableDocuments(editMaterial.documentList);

    if (available.length === 0) {
      setValidationErrors((previous) => ({
        ...previous,
        documents: "All available documents have already been added.",
      }));
      return;
    }

    clearValidationError("documents");

    const nextId = String(editMaterial.documentList.length + 1).padStart(
      2,
      "0"
    );

    setEditMaterial((prev) => ({
      ...prev,
      documentList: [
        ...prev.documentList,
        {
          id: nextId,
          documentId: null,
          document: "",
          mandatory: false,
          checklist: false,
        },
      ],
    }));
  };

  /* =========================================================
     REMOVE DOCUMENT (EDIT POPUP)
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

    clearValidationError("documents");
  };

  /* =========================================================
     SAVE MATERIAL (PUT /api/material-master/{materialCode})
  ========================================================= */

  const handleSaveMaterial = async () => {
    const errors = validateMaterial(editMaterial, {
      excludeCode: editMaterial.materialCode,
    });

    setValidationErrors((previous) => ({
      ...errors,
      documents: previous.documents,
    }));

    if (errors.materialName || errors.uom) {
      return;
    }

    setSavingEdit(true);

    try {
      const response = await api.put(
        `${API_ENDPOINT}/${editMaterial.materialCode}`,
        {
          materialName: editMaterial.materialName.trim(),
          uom: editMaterial.uom.trim(),
          documentList: mapDocumentsToApi(editMaterial.documentList),
        }
      );

      const result = response.data;

      if (!result.success) {
        throw new Error(result.message || "Failed to update material.");
      }

      const updated = mapMaterialFromApi(result.data);

      setMaterials((prev) =>
        prev.map((material) =>
          material.materialCode === updated.materialCode
            ? { ...updated, expanded: material.expanded }
            : material
        )
      );

      setShowEditPopup(false);
      resetValidationErrors();

      Swal.fire({
        icon: "success",
        title: "Updated",
        text: "Material updated successfully.",
        timer: 1500,
        showConfirmButton: false,
      });
    } catch (err) {
      const message =
        err.response?.data?.message ||
        err.message ||
        "Failed to update material.";

      setValidationErrors((previous) => ({
        ...previous,
        form: message,
      }));
    } finally {
      setSavingEdit(false);
    }
  };

  /* =========================================================
     CLOSE POPUP
  ========================================================= */

  const handleClosePopup = () => {
    setShowEditPopup(false);
    resetValidationErrors();
  };

  /* =========================================================
    OPEN ADD POPUP
  ========================================================= */

  const handleOpenAdd = () => {
    resetValidationErrors();

    setNewMaterial({
      materialCode: "",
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
    resetValidationErrors();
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

    clearValidationError(name);
  };

  /* =========================================================
    ADD DOCUMENT TO NEW MATERIAL
  ========================================================= */

  const handleAddNewDocument = () => {
    const available = getAvailableDocuments(newMaterial.documentList);

    if (available.length === 0) {
      setValidationErrors((previous) => ({
        ...previous,
        documents: "All available documents have already been added.",
      }));
      return;
    }

    clearValidationError("documents");

    const nextId = String(newMaterial.documentList.length + 1).padStart(
      2,
      "0"
    );

    setNewMaterial((prev) => ({
      ...prev,
      documentList: [
        ...prev.documentList,
        {
          id: nextId,
          documentId: null,
          document: "",
          mandatory: false,
          checklist: false,
        },
      ],
    }));
  };

  /* =========================================================
    CHANGE NEW DOCUMENT (ADD POPUP)
  ========================================================= */

  const handleNewDocumentChange = (index, field, value) => {
    clearValidationError("form");

    setNewMaterial((prev) => ({
      ...prev,
      documentList: prev.documentList.map((doc, i) => {
        if (i !== index) return doc;

        if (field === "documentId") {
          const selected = documentMasterList.find(
            (d) => d.documentId === Number(value)
          );
          return {
            ...doc,
            documentId: selected ? selected.documentId : null,
            document: selected ? selected.documentName : "",
          };
        }

        if (field === "checklist" && value === false) {
          return { ...doc, checklist: false, mandatory: false };
        }

        return { ...doc, [field]: value };
      }),
    }));
  };

  /* =========================================================
    REMOVE NEW DOCUMENT (ADD POPUP)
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

    clearValidationError("documents");
  };

  /* =========================================================
    SAVE NEW MATERIAL (POST /api/material-master)
  ========================================================= */

  const handleSaveNewMaterial = async () => {
    const errors = validateMaterial(newMaterial, { requireCode: true });

    setValidationErrors((previous) => ({
      ...errors,
      documents: previous.documents,
    }));

    if (errors.materialCode || errors.materialName || errors.uom) {
      return;
    }

    setSavingAdd(true);

    try {
      const response = await api.post(API_ENDPOINT, {
        materialCode: newMaterial.materialCode.trim(),
        materialName: newMaterial.materialName.trim(),
        uom: newMaterial.uom.trim(),
        documentList: mapDocumentsToApi(newMaterial.documentList),
      });

      const result = response.data;

      if (!result.success) {
        throw new Error(result.message || "Failed to add material.");
      }

      const saved = mapMaterialFromApi(result.data);

      setMaterials((prev) => [...prev, saved]);

      setShowAddPopup(false);

      setNewMaterial({
        materialCode: "",
        materialName: "",
        uom: "",
        documentList: [],
      });

      resetValidationErrors();

      setCurrentPage(Math.ceil((materials.length + 1) / itemsPerPage));

      Swal.fire({
        icon: "success",
        title: "Added",
        text: "Material added successfully.",
        timer: 1500,
        showConfirmButton: false,
      });
    } catch (err) {
      const message =
        err.response?.data?.message || err.message || "Failed to add material.";

      setValidationErrors((previous) => ({
        ...previous,
        form: message,
      }));
    } finally {
      setSavingAdd(false);
    }
  };

  /* =========================================================
    SEARCH
  ========================================================= */

  const filteredMaterials = materials.filter((material) => {
    const searchText = search.toLowerCase();

    return (
      material.materialCode.toLowerCase().includes(searchText) ||
      material.materialName.toLowerCase().includes(searchText) ||
      material.uom.toLowerCase().includes(searchText)
    );
  });

  /* =========================================================
    PAGINATION
  ========================================================= */

  const totalPages = Math.ceil(filteredMaterials.length / itemsPerPage);

  const safeCurrentPage =
    currentPage > totalPages && totalPages > 0 ? totalPages : currentPage;

  const startIndex = (safeCurrentPage - 1) * itemsPerPage;

  const paginatedMaterials = filteredMaterials.slice(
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
                  <th>Material Code</th>
                  <th>Material Name</th>
                  <th>Unit of Measurement</th>
                  <th>Documents</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="5" className={styles.noRecords}>
                      Loading...
                    </td>
                  </tr>
                ) : paginatedMaterials.length > 0 ? (
                  paginatedMaterials.map((material, pageIndex) => {
                    const actualIndex = startIndex + pageIndex;

                    return (
                      <React.Fragment key={material.materialCode}>
                        {/* ================= MAIN ROW ================= */}

                        <tr
                          className={`${styles.materialRow} ${
                            material.expanded ? styles.expandedRow : ""
                          }`}
                          onClick={() => handleRowClick(actualIndex)}
                        >
                          <td>{material.materialCode}</td>
                          <td>{material.materialName}</td>
                          <td>{material.uom}</td>
                          <td>{material.documents}</td>

                          <td onClick={(e) => e.stopPropagation()}>
                            <div className={styles.actionButtons}>
                              <button
                                type="button"
                                className={styles.editBtn}
                                onClick={(e) => handleEdit(e, material)}
                                title="Edit"
                              >
                                <FaEdit />
                              </button>

                              <button
                                type="button"
                                className={styles.deleteBtn}
                                onClick={(e) => handleDelete(e, material)}
                                title="Delete"
                              >
                                <FaTrash />
                              </button>
                            </div>
                          </td>
                        </tr>

                        {/* ================= EXPANDED DOCUMENT TABLE ================= */}

                        {material.expanded && (
                          <tr className={styles.subRowContainer}>
                            <td colSpan="5" className={styles.subRowCell}>
                              <div className={styles.subTableWrapper}>
                                <table className={styles.documentTable}>
                                  <thead>
                                    <tr>
                                      <th>Document ID</th>
                                      <th>Document</th>
                                      <th>Mandatory</th>
                                      <th>Checklist</th>
                                    </tr>
                                  </thead>

                                  <tbody>
                                    {material.documentList.map((document) => (
                                      <tr key={document.id}>
                                        <td>{document.id}</td>
                                        <td>{document.document}</td>
                                        <td>
                                          {document.mandatory ? "Yes" : "No"}
                                        </td>
                                        <td>
                                          {document.checklist ? "Yes" : "No"}
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan="5" className={styles.noRecords}>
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
              {filteredMaterials.length === 0 ? 0 : startIndex + 1} to{" "}
              {Math.min(startIndex + itemsPerPage, filteredMaterials.length)}{" "}
              of {filteredMaterials.length} records
            </div>

            {/* ================= PAGINATION ================= */}

            {totalPages > 1 && (
              <div className={styles.pagination}>
                <button
                  type="button"
                  disabled={safeCurrentPage === 1}
                  onClick={() => goToPage(safeCurrentPage - 1)}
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
                      safeCurrentPage === page ? styles.activePage : ""
                    }
                    onClick={() => goToPage(page)}
                  >
                    {page}
                  </button>
                ))}

                <button
                  type="button"
                  disabled={safeCurrentPage === totalPages}
                  onClick={() => goToPage(safeCurrentPage + 1)}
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
        <div className={styles.modalOverlay} onClick={handleCloseAdd}>
          <div
            className={styles.editModal}
            onClick={(e) => e.stopPropagation()}
          >
            {/* ================= HEADER ================= */}

            <div className={styles.modalHeader}>
              <h3>Add Inspection Material</h3>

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
              <div className={styles.fieldGroup}>
                <label>Material Code</label>
                <input
                  type="text"
                  name="materialCode"
                  value={newMaterial.materialCode}
                  onChange={handleNewMaterialChange}
                  className={
                    validationErrors.materialCode ? styles.errorInput : ""
                  }
                  aria-invalid={Boolean(validationErrors.materialCode)}
                  aria-describedby={
                    validationErrors.materialCode
                      ? "add-material-code-error"
                      : undefined
                  }
                  placeholder="Enter material code"
                />
                {validationErrors.materialCode && (
                  <span
                    id="add-material-code-error"
                    className={styles.errorText}
                    role="alert"
                  >
                    {validationErrors.materialCode}
                  </span>
                )}
              </div>

              <div className={styles.fieldGroup}>
                <label>Material Name</label>
                <input
                  type="text"
                  name="materialName"
                  value={newMaterial.materialName}
                  onChange={handleNewMaterialChange}
                  className={
                    validationErrors.materialName ? styles.errorInput : ""
                  }
                  aria-invalid={Boolean(validationErrors.materialName)}
                  aria-describedby={
                    validationErrors.materialName
                      ? "add-material-name-error"
                      : undefined
                  }
                  placeholder="Enter material name"
                />
                {validationErrors.materialName && (
                  <span
                    id="add-material-name-error"
                    className={styles.errorText}
                    role="alert"
                  >
                    {validationErrors.materialName}
                  </span>
                )}
              </div>

              <div className={styles.fieldGroup}>
                <label>Unit of Measurement</label>
                <select
                  name="uom"
                  value={newMaterial.uom}
                  onChange={handleNewMaterialChange}
                  className={validationErrors.uom ? styles.errorInput : ""}
                  aria-invalid={Boolean(validationErrors.uom)}
                  aria-describedby={
                    validationErrors.uom ? "add-material-uom-error" : undefined
                  }
                >
                  <option value="" disabled>
                    Select UOM
                  </option>
                  {UOM_OPTIONS.map((unit) => (
                    <option key={unit} value={unit}>
                      {unit}
                    </option>
                  ))}
                </select>
                {validationErrors.uom && (
                  <span
                    id="add-material-uom-error"
                    className={styles.errorText}
                    role="alert"
                  >
                    {validationErrors.uom}
                  </span>
                )}
              </div>
            </div>

            {/* ================= DOCUMENTS ================= */}

            <div className={styles.popupTableSection}>
              <div className={styles.popupTableHeader}>
                <h4>Documents</h4>

                <button
                  type="button"
                  className={styles.addDocumentBtn}
                  onClick={handleAddNewDocument}
                >
                  + Add Document
                </button>
              </div>

              {validationErrors.documents && (
                <span className={styles.sectionErrorText} role="alert">
                  {validationErrors.documents}
                </span>
              )}

              <div className={styles.popupTableWrapper}>
                <table className={styles.popupDocumentTable}>
                  <thead>
                    <tr>
                      <th>Document ID</th>
                      <th>Document</th>
                      <th>Checklist</th>
                      <th>Mandatory</th>
                      <th>Action</th>
                    </tr>
                  </thead>

                  <tbody>
                    {newMaterial.documentList.length > 0 ? (
                      newMaterial.documentList.map((document, index) => (
                        <tr key={index}>
                          <td>{document.id}</td>

                          <td>
                            <select
                              value={document.documentId || ""}
                              onChange={(e) =>
                                handleNewDocumentChange(
                                  index,
                                  "documentId",
                                  e.target.value
                                )
                              }
                            >
                              <option value="" disabled>
                                Select document
                              </option>
                              {getDropdownOptions(
                                newMaterial.documentList,
                                document.documentId
                              ).map((doc) => (
                                <option
                                  key={doc.documentId}
                                  value={doc.documentId}
                                >
                                  {doc.documentName}
                                </option>
                              ))}
                            </select>
                          </td>

                          <td>
                            <label className={styles.checkboxWrapper}>
                              <input
                                type="checkbox"
                                checked={document.checklist}
                                onChange={(e) =>
                                  handleNewDocumentChange(
                                    index,
                                    "checklist",
                                    e.target.checked
                                  )
                                }
                              />
                              <span>Checklist</span>
                            </label>
                          </td>

                          <td>
                            {document.checklist ? (
                              <label className={styles.checkboxWrapper}>
                                <input
                                  type="checkbox"
                                  checked={document.mandatory}
                                  onChange={(e) =>
                                    handleNewDocumentChange(
                                      index,
                                      "mandatory",
                                      e.target.checked
                                    )
                                  }
                                />
                                <span>Mandatory</span>
                              </label>
                            ) : (
                              <span className={styles.disabledText}>—</span>
                            )}
                          </td>

                          <td>
                            <button
                              type="button"
                              className={styles.removeBtn}
                              onClick={() => handleRemoveNewDocument(index)}
                            >
                              Remove
                            </button>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td
                          colSpan="5"
                          className={styles.emptyDocumentMessage}
                        >
                          Click "+ Add Document" to add documents.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* ================= ACTIONS ================= */}

            {validationErrors.form && (
              <div className={styles.formError} role="alert">
                {validationErrors.form}
              </div>
            )}

            <div className={styles.modalActions}>
              <button
                type="button"
                className={styles.modalCancelBtn}
                onClick={handleCloseAdd}
                disabled={savingAdd}
              >
                Cancel
              </button>

              <button
                type="button"
                className={styles.modalSaveBtn}
                onClick={handleSaveNewMaterial}
                disabled={savingAdd}
              >
                {savingAdd ? "Adding..." : "Add"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================
          EDIT POPUP
      ===================================================== */}

      {showEditPopup && (
        <div className={styles.modalOverlay} onClick={handleClosePopup}>
          <div
            className={styles.editModal}
            onClick={(e) => e.stopPropagation()}
          >
            {/* ================= MODAL HEADER ================= */}

            <div className={styles.modalHeader}>
              <h3>Edit Inspection Material</h3>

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
                <label>Material Code</label>
                <input
                  type="text"
                  name="materialCode"
                  value={editMaterial.materialCode}
                  onChange={handleMaterialChange}
                  disabled
                />
              </div>

              <div className={styles.fieldGroup}>
                <label>Material Name</label>
                <input
                  type="text"
                  name="materialName"
                  value={editMaterial.materialName}
                  onChange={handleMaterialChange}
                  className={
                    validationErrors.materialName ? styles.errorInput : ""
                  }
                  aria-invalid={Boolean(validationErrors.materialName)}
                  aria-describedby={
                    validationErrors.materialName
                      ? "edit-material-name-error"
                      : undefined
                  }
                />
                {validationErrors.materialName && (
                  <span
                    id="edit-material-name-error"
                    className={styles.errorText}
                    role="alert"
                  >
                    {validationErrors.materialName}
                  </span>
                )}
              </div>

              <div className={styles.fieldGroup}>
                <label>UOM</label>
                <select
                  name="uom"
                  value={editMaterial.uom}
                  onChange={handleMaterialChange}
                  className={validationErrors.uom ? styles.errorInput : ""}
                  aria-invalid={Boolean(validationErrors.uom)}
                  aria-describedby={
                    validationErrors.uom
                      ? "edit-material-uom-error"
                      : undefined
                  }
                >
                  <option value="" disabled>
                    Select UOM
                  </option>
                  {UOM_OPTIONS.map((unit) => (
                    <option key={unit} value={unit}>
                      {unit}
                    </option>
                  ))}
                </select>
                {validationErrors.uom && (
                  <span
                    id="edit-material-uom-error"
                    className={styles.errorText}
                    role="alert"
                  >
                    {validationErrors.uom}
                  </span>
                )}
              </div>
            </div>

            {/* ================= DOCUMENT TABLE ================= */}

            <div className={styles.popupTableSection}>
              <div className={styles.popupTableHeader}>
                <h4>Documents</h4>

                <button
                  type="button"
                  className={styles.addDocumentBtn}
                  onClick={handleAddDocument}
                >
                  + Add Document
                </button>
              </div>

              {validationErrors.documents && (
                <span className={styles.sectionErrorText} role="alert">
                  {validationErrors.documents}
                </span>
              )}

              <div className={styles.popupTableWrapper}>
                <table className={styles.popupDocumentTable}>
                  <thead>
                    <tr>
                      <th>Document ID</th>
                      <th>Document</th>
                      <th>Checklist</th>
                      <th>Mandatory</th>
                      <th>Action</th>
                    </tr>
                  </thead>

                  <tbody>
                    {editMaterial.documentList.map((document, index) => (
                      <tr key={index}>
                        <td>{document.id}</td>

                        <td>
                          <select
                            value={document.documentId || ""}
                            onChange={(e) =>
                              handleDocumentChange(
                                index,
                                "documentId",
                                e.target.value
                              )
                            }
                          >
                            <option value="" disabled>
                              Select document
                            </option>
                            {getDropdownOptions(
                              editMaterial.documentList,
                              document.documentId
                            ).map((doc) => (
                              <option
                                key={doc.documentId}
                                value={doc.documentId}
                              >
                                {doc.documentName}
                              </option>
                            ))}
                          </select>
                        </td>

                        <td>
                          <label className={styles.checkboxWrapper}>
                            <input
                              type="checkbox"
                              checked={document.checklist}
                              onChange={(e) =>
                                handleDocumentChange(
                                  index,
                                  "checklist",
                                  e.target.checked
                                )
                              }
                            />
                            <span>Checklist</span>
                          </label>
                        </td>

                        <td>
                          {document.checklist ? (
                            <label className={styles.checkboxWrapper}>
                              <input
                                type="checkbox"
                                checked={document.mandatory}
                                onChange={(e) =>
                                  handleDocumentChange(
                                    index,
                                    "mandatory",
                                    e.target.checked
                                  )
                                }
                              />
                              <span>Mandatory</span>
                            </label>
                          ) : (
                            <span className={styles.disabledText}>—</span>
                          )}
                        </td>

                        <td>
                          <button
                            type="button"
                            className={styles.removeBtn}
                            onClick={() => handleRemoveDocument(index)}
                          >
                            Remove
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* ================= MODAL ACTIONS ================= */}

            {validationErrors.form && (
              <div className={styles.formError} role="alert">
                {validationErrors.form}
              </div>
            )}

            <div className={styles.modalActions}>
              <button
                type="button"
                className={styles.modalCancelBtn}
                onClick={handleClosePopup}
                disabled={savingEdit}
              >
                Cancel
              </button>

              <button
                type="button"
                className={styles.modalSaveBtn}
                onClick={handleSaveMaterial}
                disabled={savingEdit}
              >
                {savingEdit ? "Saving..." : "Save"}
              </button>
            </div>
          </div>
        </div>
      )}

      <Outlet />
    </div>
  );
}
