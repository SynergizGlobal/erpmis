import React, { useState, useEffect } from "react";
import { Outlet } from "react-router-dom";
import {
  FaEdit,
  FaTrash,
  FaTimes,
  FaPlusCircle,
  FaSearch,
  FaChevronLeft,
  FaChevronRight,
} from "react-icons/fa";
import Swal from "sweetalert2";

import styles from "./InspectionDocumentsMaster.module.css";
import { API_BASE_URL } from "../../../../../config";

const API_ENDPOINT = `${API_BASE_URL}/api/document-master`;

export default function InspectionDocumentsMaster() {

  /* =========================================================
     DOCUMENT DATA
  ========================================================= */

  const [documents, setDocuments] = useState([]);

  const [loading, setLoading] = useState(true);

  /* =========================================================
     EDIT STATE
  ========================================================= */

  const [editingId, setEditingId] = useState(null);

  const [editData, setEditData] = useState({
    documentName: "",
  });

  const [savingEdit, setSavingEdit] = useState(false);

  /* =========================================================
     ADD POPUP
  ========================================================= */

  const [showAddPopup, setShowAddPopup] = useState(false);

  const [newDocument, setNewDocument] = useState({
    documentName: "",
  });

  const [savingAdd, setSavingAdd] = useState(false);
  const [addError, setAddError] = useState("");

  /* =========================================================
     SEARCH
  ========================================================= */

  const [search, setSearch] = useState("");

  /* =========================================================
     PAGINATION
  ========================================================= */

  const [currentPage, setCurrentPage] = useState(1);

  const [itemsPerPage] = useState(5);

  /* =========================================================
     FETCH DOCUMENTS (GET /api/document-master)
  ========================================================= */

  const fetchDocuments = async () => {

    setLoading(true);

    try {
      const res = await fetch(API_ENDPOINT);
      const result = await res.json();

      if (!res.ok || !result.success) {
        throw new Error(result.message || "Failed to load documents.");
      }

      setDocuments(result.data);
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Error",
        text: err.message || "Failed to load documents.",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDocuments();
  }, []);

  /* =========================================================
     EDIT
  ========================================================= */

  const handleEdit = (row) => {

    setEditingId(row.documentId);

    setEditData({
      documentName: row.documentName,
    });
  };

  /* =========================================================
     EDIT CHANGE
  ========================================================= */

  const handleEditChange = (e) => {

    const { name, value } = e.target;

    setEditData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  /* =========================================================
     SAVE EDIT (PUT /api/document-master/{documentId})
  ========================================================= */

  const handleSaveEdit = async (documentId) => {

    if (!editData.documentName.trim()) {
      Swal.fire({
        icon: "warning",
        title: "Missing Document",
        text: "Please enter Document.",
      });
      return;
    }
	
	if (isDuplicateDocumentName(editData.documentName, documentId)) {
	  Swal.fire({ icon: "warning", title: "Duplicate Document", text: "A document with this name already exists." });
	  return;
	}
    setSavingEdit(true);

    try {
      const res = await fetch(`${API_ENDPOINT}/${documentId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          documentName: editData.documentName.trim(),
        }),
      });

      const result = await res.json();

      if (!res.ok || !result.success) {
        throw new Error(result.message || "Failed to update document.");
      }

      setDocuments((prev) =>
        prev.map((item) =>
          item.documentId === documentId ? result.data : item
        )
      );

      setEditingId(null);

      Swal.fire({
        icon: "success",
        title: "Updated",
        text: "Document updated successfully.",
        timer: 1500,
        showConfirmButton: false,
      });
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Error",
        text: err.message || "Failed to update document.",
      });
    } finally {
      setSavingEdit(false);
    }
  };

  /* =========================================================
     CANCEL EDIT
  ========================================================= */

  const handleCancelEdit = () => {
    setEditingId(null);
  };

  /* =========================================================
     DELETE (DELETE /api/document-master/{documentId})
  ========================================================= */

  const handleDelete = async (row) => {

    const confirmResult = await Swal.fire({
      icon: "warning",
      title: "Are you sure?",
      text: `Do you want to delete "${row.documentName}"?`,
      showCancelButton: true,
      confirmButtonText: "Yes, delete it",
      cancelButtonText: "Cancel",
      confirmButtonColor: "#d33",
    });

    if (!confirmResult.isConfirmed) return;

    try {
      const res = await fetch(`${API_ENDPOINT}/${row.documentId}`, {
        method: "DELETE",
      });

      const result = await res.json();

      if (!res.ok || !result.success) {
        // Surfaces the FK-conflict message from DataIntegrityViolationException (409)
        throw new Error(result.message || "Failed to delete document.");
      }

      setDocuments((prev) =>
        prev.filter((item) => item.documentId !== row.documentId)
      );

      setEditingId(null);

      setCurrentPage(1);

      Swal.fire({
        icon: "success",
        title: "Deleted",
        text: "Document deleted successfully.",
        timer: 1500,
        showConfirmButton: false,
      });
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Error",
        text: err.message || "Failed to delete document.",
      });
    }
  };

  /* =========================================================
     NEW DOCUMENT CHANGE
  ========================================================= */

  const handleNewDocumentChange = (e) => {

    const { name, value } = e.target;

    setAddError("");

    setNewDocument((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  /* =========================================================
     OPEN ADD POPUP
  ========================================================= */

  const handleOpenAdd = () => {

    setNewDocument({
      documentName: "",
    });

    setAddError("");
    setShowAddPopup(true);
  };

  const handleCloseAdd = () => {
    setAddError("");
    setShowAddPopup(false);
  };

  /* =========================================================
     ADD DOCUMENT (POST /api/document-master)
  ========================================================= */

  const handleAddDocument = async (e) => {

    e.preventDefault();

    if (!newDocument.documentName.trim()) {
      setAddError("Please enter Document.");
      return;
    }

    if (isDuplicateDocumentName(newDocument.documentName)) {
      setAddError("A document with this name already exists.");
      return;
    }

    setAddError("");
    setSavingAdd(true);

    try {
      const res = await fetch(API_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          documentName: newDocument.documentName.trim(),
        }),
      });

      const result = await res.json();

      if (!res.ok || !result.success) {
        throw new Error(result.message || "Failed to add document.");
      }

      setDocuments((prev) => [...prev, result.data]);

      setNewDocument({
        documentName: "",
      });

      setAddError("");
      setShowAddPopup(false);

      /*
        Move to the page where the newly added record appears.
      */
      setCurrentPage(
        Math.ceil((documents.length + 1) / itemsPerPage)
      );

      Swal.fire({
        icon: "success",
        title: "Added",
        text: "Document added successfully.",
        timer: 1500,
        showConfirmButton: false,
      });
    } catch (err) {
      setAddError(err.message || "Failed to add document.");
    } finally {
      setSavingAdd(false);
    }
  };

  /* =========================================================
     SEARCH
  ========================================================= */

  const filteredDocuments = documents.filter((item) => {

    const searchText = search.toLowerCase().trim();

    return (
      String(item.documentId).toLowerCase().includes(searchText) ||
      item.documentName.toLowerCase().includes(searchText)
    );
  });

  /* =========================================================
     PAGINATION
  ========================================================= */

  const totalPages = Math.ceil(
    filteredDocuments.length / itemsPerPage
  );

  const safeCurrentPage =
    currentPage > totalPages && totalPages > 0
      ? totalPages
      : currentPage;

  const startIndex =
    (safeCurrentPage - 1) * itemsPerPage;

  const paginatedDocuments =
    filteredDocuments.slice(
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

    if (page < 1 || page > totalPages) {
      return;
    }

    setCurrentPage(page);
  };
  
  const isDuplicateDocumentName = (name, excludeId = null) => {
    const trimmed = name.trim().toLowerCase();
    return documents.some(
      (d) =>
        d.documentName.trim().toLowerCase() === trimmed &&
        d.documentId !== excludeId
    );
  };

  /* =========================================================
     RENDER
  ========================================================= */

  return (
    <>
    <div className={styles.container}>

      <div className="card">

        {/* =====================================================
            PAGE HEADER
        ===================================================== */}

        <div className="formHeading">

          <h2 className="center-align">
            Documents Master
          </h2>

        </div>

        {/* =====================================================
            MAIN CONTENT
        ===================================================== */}

        <div className="innerPage">

          {/* =================================================
              TOP ACTIONS
          ================================================= */}

          <div className={styles.topActions}>

            <button
              type="button"
              className="btn btn-primary"
              onClick={handleOpenAdd}
            >
              <FaPlusCircle />

              <span>
                Add Document
              </span>
            </button>

          </div>

          {/* =================================================
              SEARCH
          ================================================= */}

          <div className={styles.searchBox}>

            <input
              type="text"
              placeholder="Search documents..."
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

          {/* =================================================
              TABLE
          ================================================= */}

          <div className={styles.tableWrapper}>
          
            <table className={styles.materialTable}>

              <thead>

                <tr>

                  <th>
                    Document ID
                  </th>

                  <th>
                    Document
                  </th>

                  <th className={styles.actionColumn}>
                    Actions
                  </th>

                </tr>

              </thead>

              <tbody>

                {loading ? (

                  <tr>
                    <td colSpan="3" className={styles.noRecords}>
                      Loading...
                    </td>
                  </tr>

                ) : paginatedDocuments.length > 0 ? (

                  paginatedDocuments.map((row) => (

                    <tr key={row.documentId}>

                      {/* DOCUMENT ID */}

                      <td>
                        {row.documentId}
                      </td>

                      {/* DOCUMENT */}

                      <td>

                        {editingId === row.documentId ? (

                          <input
                            type="text"
                            name="documentName"
                            value={editData.documentName}
                            onChange={handleEditChange}
                            className={styles.editInput}
                            autoFocus
                          />

                        ) : (

                          <span>
                            {row.documentName}
                          </span>

                        )}

                      </td>

                      {/* ACTIONS */}

                      <td>

                        {editingId === row.documentId ? (

                          <div className={styles.editActions}>

                            <button
                              type="button"
                              className={styles.saveBtn}
                              disabled={savingEdit}
                              onClick={() =>
                                handleSaveEdit(row.documentId)
                              }
                            >
                              {savingEdit ? "Saving..." : "Save"}
                            </button>

                            <button
                              type="button"
                              className={styles.cancelBtn}
                              disabled={savingEdit}
                              onClick={handleCancelEdit}
                            >
                              Cancel
                            </button>

                          </div>

                        ) : (

                          <div className={styles.actionButtons}>

                            <button
                              type="button"
                              className={styles.editBtn}
                              onClick={() =>
                                handleEdit(row)
                              }
                              title="Edit"
                            >
                              <FaEdit />
                            </button>

                            <button
                              type="button"
                              className={styles.deleteBtn}
                              onClick={() =>
                                handleDelete(row)
                              }
                              title="Delete"
                            >
                              <FaTrash />
                            </button>

                          </div>

                        )}

                      </td>

                    </tr>

                  ))

                ) : (

                  <tr>

                    <td
                      colSpan="3"
                      className={styles.noRecords}
                    >
                      No records found
                    </td>

                  </tr>

                )}

              </tbody>

            </table>

          </div>

          {/* =================================================
              TABLE FOOTER
          ================================================= */}

          <div className={styles.tableFooter}>

            {/* RECORD COUNT */}

            <div className={styles.recordCount}>

              Showing{" "}

              {filteredDocuments.length === 0
                ? 0
                : startIndex + 1}

              {" "}to{" "}

              {Math.min(
                startIndex + itemsPerPage,
                filteredDocuments.length
              )}

              {" "}of{" "}

              {filteredDocuments.length}

              {" "}records

            </div>

            {/* =================================================
                PAGINATION
            ================================================= */}

            {totalPages > 1 && (

              <div className={styles.pagination}>

                {/* PREVIOUS */}

                <button
                  type="button"
                  disabled={safeCurrentPage === 1}
                  onClick={() =>
                    goToPage(
                      safeCurrentPage - 1
                    )
                  }
                >
                  <FaChevronLeft />
                </button>

                {/* PAGE NUMBERS */}

                {Array.from(
                  {
                    length: totalPages,
                  },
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

                {/* NEXT */}

                <button
                  type="button"
                  disabled={
                    safeCurrentPage === totalPages
                  }
                  onClick={() =>
                    goToPage(
                      safeCurrentPage + 1
                    )
                  }
                >
                  <FaChevronRight />
                </button>

              </div>

            )}

          </div>

        </div>

      </div>

    </div>

      {/* =====================================================
          ADD DOCUMENT POPUP
      ===================================================== */}

      {showAddPopup && (

        <div
          className={styles.modalOverlay}
          onClick={handleCloseAdd}
        >

          <div
            className={styles.modal}
            onClick={(e) =>
              e.stopPropagation()
            }
          >

            {/* MODAL HEADER */}

            <div className={styles.modalHeader}>

              <h3>
                Add Document
              </h3>

              <button
                type="button"
                className={styles.closeBtn}
                onClick={handleCloseAdd}
              >
                ×
              </button>

            </div>

            {/* FORM */}

            <form
              onSubmit={handleAddDocument}
            >

              {/* DOCUMENT ID */}

              <div className={styles.formGroup}>

                <label>
                  Document ID
                </label>

                <input
                  type="text"
                  value="Auto"
                  disabled
                />

                <small>
                  Document ID will be generated automatically.
                </small>

              </div>

              {/* DOCUMENT */}

              <div className={styles.formGroup}>

                <label>
                  Document
                  <span>*</span>
                </label>

                <input
                  type="text"
                  name="documentName"
                  value={newDocument.documentName}
                  onChange={handleNewDocumentChange}
                  className={addError ? styles.errorInput : ""}
                  placeholder="Enter document name"
                  aria-invalid={Boolean(addError)}
                  aria-describedby={addError ? "add-document-error" : undefined}
                  autoFocus
                />

                {addError && (
                  <span
                    id="add-document-error"
                    className={styles.errorText}
                    role="alert"
                  >
                    {addError}
                  </span>
                )}

              </div>

              {/* MODAL ACTIONS */}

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
                  type="submit"
                  className={styles.modalSaveBtn}
                  disabled={savingAdd}
                >
                  {savingAdd ? "Adding..." : "Add Document"}
                </button>

              </div>

            </form>

          </div>

        </div>

      )}

      <Outlet />

      </>

  );
}
