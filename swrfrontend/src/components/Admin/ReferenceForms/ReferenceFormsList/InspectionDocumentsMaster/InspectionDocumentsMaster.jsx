import React, { useState } from "react";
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

import styles from "./InspectionDocumentsMaster.module.css";

export default function InspectionDocumentsMaster() {

  /* =========================================================
     DOCUMENT DATA
  ========================================================= */

  const [documents, setDocuments] = useState([
    {
      id: "01",
      document: "Material Receipt",
    },
    {
      id: "02",
      document: "Images",
    },
    {
      id: "03",
      document: "Delivery Receipt",
    },
    {
      id: "04",
      document: "Manufacturer Certificate",
    },
  ]);

  /* =========================================================
     EDIT STATE
  ========================================================= */

  const [editingId, setEditingId] = useState(null);

  const [editData, setEditData] = useState({
    document: "",
  });

  /* =========================================================
     ADD POPUP
  ========================================================= */

  const [showAddPopup, setShowAddPopup] = useState(false);

  const [newDocument, setNewDocument] = useState({
    document: "",
  });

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
     EDIT
  ========================================================= */

  const handleEdit = (row) => {

    setEditingId(row.id);

    setEditData({
      document: row.document,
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
     SAVE EDIT
  ========================================================= */

  const handleSaveEdit = (id) => {

    if (!editData.document.trim()) {
      alert("Please enter Document.");
      return;
    }

    setDocuments((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              document: editData.document.trim(),
            }
          : item
      )
    );

    setEditingId(null);
  };

  /* =========================================================
     CANCEL EDIT
  ========================================================= */

  const handleCancelEdit = () => {
    setEditingId(null);
  };

  /* =========================================================
     DELETE
  ========================================================= */

  const handleDelete = (row) => {

    const confirmed = window.confirm(
      `Are you sure you want to delete "${row.document}"?`
    );

    if (!confirmed) return;

    setDocuments((prev) =>
      prev.filter((item) => item.id !== row.id)
    );

    setEditingId(null);

    setCurrentPage(1);
  };

  /* =========================================================
     NEW DOCUMENT CHANGE
  ========================================================= */

  const handleNewDocumentChange = (e) => {

    const { name, value } = e.target;

    setNewDocument((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  /* =========================================================
     GENERATE DOCUMENT ID
  ========================================================= */

  const generateDocumentId = () => {

    if (documents.length === 0) {
      return "01";
    }

    const maxId = Math.max(
      ...documents.map((item) => Number(item.id) || 0)
    );

    return String(maxId + 1).padStart(2, "0");
  };

  /* =========================================================
     OPEN ADD POPUP
  ========================================================= */

  const handleOpenAdd = () => {

    setNewDocument({
      document: "",
    });

    setShowAddPopup(true);
  };

  /* =========================================================
     ADD DOCUMENT
  ========================================================= */

  const handleAddDocument = (e) => {

    e.preventDefault();

    if (!newDocument.document.trim()) {
      alert("Please enter Document.");
      return;
    }

    const nextId = generateDocumentId();

    const newRow = {
      id: nextId,
      document: newDocument.document.trim(),
    };

    setDocuments((prev) => [
      ...prev,
      newRow,
    ]);

    setNewDocument({
      document: "",
    });

    setShowAddPopup(false);

    /*
      Move to the page where the newly added record appears.
    */
    setCurrentPage(
      Math.ceil((documents.length + 1) / itemsPerPage)
    );
  };

  /* =========================================================
     SEARCH
  ========================================================= */

  const filteredDocuments = documents.filter((item) => {

    const searchText = search.toLowerCase().trim();

    return (
      item.id.toLowerCase().includes(searchText) ||
      item.document.toLowerCase().includes(searchText)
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

                {paginatedDocuments.length > 0 ? (

                  paginatedDocuments.map((row) => (

                    <tr key={row.id}>

                      {/* DOCUMENT ID */}

                      <td>
                        {row.id}
                      </td>

                      {/* DOCUMENT */}

                      <td>

                        {editingId === row.id ? (

                          <input
                            type="text"
                            name="document"
                            value={editData.document}
                            onChange={handleEditChange}
                            className={styles.editInput}
                            autoFocus
                          />

                        ) : (

                          <span>
                            {row.document}
                          </span>

                        )}

                      </td>

                      {/* ACTIONS */}

                      <td>

                        {editingId === row.id ? (

                          <div className={styles.editActions}>

                            <button
                              type="button"
                              className={styles.saveBtn}
                              onClick={() =>
                                handleSaveEdit(row.id)
                              }
                            >
                              Save
                            </button>

                            <button
                              type="button"
                              className={styles.cancelBtn}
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
          onClick={() =>
            setShowAddPopup(false)
          }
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
                onClick={() =>
                  setShowAddPopup(false)
                }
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
                  value={generateDocumentId()}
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
                  name="document"
                  value={newDocument.document}
                  onChange={handleNewDocumentChange}
                  placeholder="Enter document name"
                  autoFocus
                />

              </div>

              {/* MODAL ACTIONS */}

              <div className={styles.modalActions}>

                <button
                  type="button"
                  className={styles.modalCancelBtn}
                  onClick={() =>
                    setShowAddPopup(false)
                  }
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className={styles.modalSaveBtn}
                >
                  Add Document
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